import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { stripVTControlCharacters } from "node:util"

// XML 1.0 forbids C0 control chars (except TAB, LF, CR), DEL, and U+FFFE/U+FFFF even inside CDATA.
// oxlint-disable-next-line no-control-regex
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g

function sanitizeXmlText(value) {
  return stripVTControlCharacters(String(value ?? "")).replaceAll(INVALID_XML_CHARS, "")
}

function escapeXml(value) {
  return sanitizeXmlText(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

function escapeCdata(value) {
  return sanitizeXmlText(value).replaceAll("]]>", "]]]]><![CDATA[>")
}

function toPosixRelativePath(filePath) {
  const relative = path.relative(process.cwd(), filePath)
  return relative.split(path.sep).join("/")
}

function getDurationMs(testCase) {
  const diagnostic = testCase.diagnostic?.()
  const rawDuration = diagnostic?.duration ?? 0
  return Math.max(0, Math.round(rawDuration))
}

function formatFailureElement(result) {
  const firstError = result.errors?.[0]
  const message = firstError?.message || "Test failed"
  const stack = firstError?.stack || message
  return `      <failure message="${escapeXml(message)}"><![CDATA[${escapeCdata(stack)}]]></failure>`
}

function formatTestCaseXml(testCase) {
  const name = escapeXml(testCase.fullName || testCase.name)
  const duration = getDurationMs(testCase)
  const result = testCase.result?.() ?? { state: "passed" }

  if (result.state === "skipped" || result.state === "pending") {
    const note = escapeXml(result.note || "Skipped")
    return [
      `    <testCase name="${name}" duration="${duration}">`,
      `      <skipped message="${note}"/>`,
      "    </testCase>",
    ].join("\n")
  }

  if (result.state === "failed") {
    return [
      `    <testCase name="${name}" duration="${duration}">`,
      formatFailureElement(result),
      "    </testCase>",
    ].join("\n")
  }

  return `    <testCase name="${name}" duration="${duration}"/>`
}

function formatModuleXml(testModule) {
  const filePath = escapeXml(toPosixRelativePath(testModule.moduleId))
  const cases = Array.from(testModule.children.allTests(), formatTestCaseXml)
  if (cases.length === 0) {
    return `  <file path="${filePath}"/>`
  }
  return [`  <file path="${filePath}">`, ...cases, "  </file>"].join("\n")
}

export default class VitestSonarReporter {
  constructor(options = {}) {
    this.outputFile = options.outputFile || "coverage/sonar-test-report.xml"
  }

  onTestRunEnd(testModules) {
    const fileBlocks = testModules.map(formatModuleXml)
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<testExecutions version="1">',
      ...fileBlocks,
      "</testExecutions>",
      "",
    ].join("\n")

    const targetPath = path.resolve(process.cwd(), this.outputFile)
    mkdirSync(path.dirname(targetPath), { recursive: true })
    writeFileSync(targetPath, xml, "utf8")
  }
}

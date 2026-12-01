import { adapterOas } from "@kubb/adapter-oas"
import { pluginFetch } from "@kubb/plugin-fetch"
import { pluginReactQuery } from "@kubb/plugin-react-query"
import { pluginTs } from "@kubb/plugin-ts"
import { pluginZod } from "@kubb/plugin-zod"
import { defineConfig } from "kubb/config"

export default defineConfig({
  root: ".",
  input: "./openapi/v1.json",
  output: {
    path: "./src/api/generated",
    clean: true,
  },
  adapter: adapterOas({
    integerType: "number",
    dateType: "stringOffset",
    emptySchemaType: "unknown",
  }),
  plugins: [
    pluginTs({
      output: {
        path: "types",
      },
    }),
    pluginZod({
      output: {
        path: "zod",
      },
      guidType: "guid",
    }),
    pluginFetch({
      output: {
        path: "clients",
      },
      group: {
        type: "tag",
      },
      importPath: "@/api/client",
      validator: "zod",
    }),
    pluginReactQuery({
      output: {
        path: "hooks",
      },
      group: {
        type: "tag",
      },
      hooks: true,
    }),
  ],
})

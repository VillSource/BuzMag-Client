import { defineConfig } from 'kubb';
import { adapterOas } from '@kubb/adapter-oas';
import { pluginTs } from '@kubb/plugin-ts';
import { pluginZod } from '@kubb/plugin-zod';
import { pluginClient } from '@kubb/plugin-client';
import { pluginReactQuery } from '@kubb/plugin-react-query';

export default defineConfig({
  root: '.',
  input: './openapi/v1.json',
  output: {
    path: './src/core/api/generated',
    clean: true,
  },
  adapter: adapterOas(),
  plugins: [
    pluginTs({
      output: {
        path: './types',
      },
      group: {
        type: 'tag',
      },
      enumType: 'asConst',
      dateType: 'string',
    }),
    pluginZod({
      output: {
        path: './zod',
      },
      group: {
        type: 'tag',
      },
      dateType: 'string',
    }),
    pluginClient({
      output: {
        path: './clients',
      },
      group: {
        type: 'tag',
      },
      importPath: '@/core/utils/kubb-client',
    }),
    pluginReactQuery({
      output: {
        path: './hooks',
      },
      group: {
        type: 'tag',
      },
      client: 'client',
      hooks: true,
    }),
  ],
});

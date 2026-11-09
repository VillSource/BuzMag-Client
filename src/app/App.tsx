import { RouterProvider } from '@tanstack/react-router';
import { AppProviders } from '@/app/providers/app-providers';
import { ShellBootstrap } from '@/app/bootstrap-loader';
import { ShellRuntime } from '@/app/shell-runtime';
import { router } from '@/routes/router';

export function App() {
  return (
    <AppProviders>
      <ShellBootstrap>
        <ShellRuntime>
          <RouterProvider router={router} />
        </ShellRuntime>
      </ShellBootstrap>
    </AppProviders>
  );
}

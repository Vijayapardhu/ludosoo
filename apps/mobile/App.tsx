import { AuthProvider } from "./src/auth/AuthContext";
import { AuthScreen } from "./src/auth/AuthScreen";

export default function App(): React.JSX.Element {
  return (
    <AuthProvider>
      <AuthScreen />
    </AuthProvider>
  );
}

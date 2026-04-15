import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import { AuthProvider } from "./app/context/AuthContext";
import { ThemeProvider } from "./app/context/ThemeContext";
import { ConfigProvider } from "./app/context/ConfigContext";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <ConfigProvider>
    <AuthProvider>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </AuthProvider>
  </ConfigProvider>
);
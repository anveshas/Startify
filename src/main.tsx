import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import AuthProvider from "./context/AuthContext";
import { QueryProvider } from "./lib/react-query/QueryProvider";

const root = ReactDOM.createRoot(document.getElementById("root")!);

if (!import.meta.env.VITE_APPWRITE_PROJECT_ID) {
  root.render(
    <p style={{ color: "white", padding: 24, fontFamily: "sans-serif" }}>
      Appwrite is not configured. Create a <code>.env</code> file (see the
      README: run <code>npm run setup:appwrite</code>) and restart{" "}
      <code>npm run dev</code>.
    </p>
  );
} else {
  root.render(
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
    <QueryProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryProvider>
  </BrowserRouter>
);
}

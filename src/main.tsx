import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

document.getElementById("cj")?.addEventListener("load", () => {
  const f = [...document.fonts].find(x => /studio|cl[eé]ment/i.test(x.family));
  if (f) document.documentElement.style.setProperty("--font", `"${f.family.replace(/"/g, "")}",system-ui,sans-serif`);
});
createRoot(document.getElementById("root")!).render(<App />);

import { useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";

function LoginPage({ onLogin }) {
  const dialog = useDialog();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      const user = await api("/api/login", {
        method: "POST",
        body: JSON.stringify({ login, password }),
      });
      onLogin(user);
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  return (
    <div className="login-page">
      <form className="login-box" onSubmit={handleSubmit}>
        <img src="/logo.png" className="login-logo" alt="Логотип" />
        <h1>ООО «АртПад»</h1>
        <label>
          Логин
          <input value={login} onChange={(event) => setLogin(event.target.value)} required />
        </label>
        <label>
          Пароль
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button type="submit" className="accent">Войти</button>
        <button type="button" onClick={() => onLogin({ fullName: "Гость", role: "Гость" })}>
          Войти как гость
        </button>
      </form>
    </div>
  );
}

export default LoginPage;
import { useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";
import Logo from "../Logo";

function LoginPage({ onLogin }) {
  const dialog = useDialog();
  const [mode, setMode] = useState("login");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  async function handleLogin(event) {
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

  async function handleRegister(event) {
    event.preventDefault();
    try {
      await api("/api/register", {
        method: "POST",
        body: JSON.stringify({ login, password, fullName }),
      });
      await dialog.info("Регистрация прошла успешно. Теперь войдите с новым логином и паролем.");
      setMode("login");
      setPassword("");
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  function quickFill(name, pass) {
    setLogin(name);
    setPassword(pass);
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-left">
          <div className="brand">
            <Logo size={40} />
            <span className="brand-name">АРТПАД</span>
          </div>
          <h1 className="login-title">Коврики для мыши с принтами по играм и аниме</h1>
          <p className="login-text">
            Дизайнерские коврики на заказ: линейки «Игры», «Аниме» и «Классика».
            Выдача в пунктах выдачи.
          </p>
          <div className="login-tags">
            <span>Dota 2</span>
            <span>CS2</span>
            <span>Apex Legends</span>
            <span>Наруто</span>
            <span>One Piece</span>
          </div>
        </div>

        <div className="login-right">
          <h2>{mode === "login" ? "Вход в систему" : "Регистрация клиента"}</h2>
          <p className="login-hint">
            {mode === "login"
              ? "Войдите в аккаунт или откройте каталог как гость."
              : "Новый пользователь получает роль «Клиент»."}
          </p>

          <form onSubmit={mode === "login" ? handleLogin : handleRegister}>
            <label>
              Логин
              <input
                value={login}
                onChange={(event) => setLogin(event.target.value)}
                placeholder="Введите логин"
                required
                minLength={3}
              />
            </label>
            {mode === "register" && (
              <label>
                ФИО
                <input
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Иванов Иван Иванович"
                  required
                />
              </label>
            )}
            <label>
              Пароль
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Введите пароль"
                required
                minLength={mode === "register" ? 6 : undefined}
              />
            </label>
            <button type="submit" className="accent wide">
              {mode === "login" ? "Войти" : "Зарегистрироваться"}
            </button>
          </form>

          <div className="divider">или</div>

          {mode === "login" && (
            <button className="wide" onClick={() => onLogin({ fullName: "Гость", role: "Гость" })}>
              Смотреть каталог как гость
            </button>
          )}

          <button
            className="link wide"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Зарегистрироваться" : "У меня уже есть аккаунт"}
          </button>

          {mode === "login" && (
            <div className="quick">
              <span>Быстрый вход:</span>
              <div>
                <button type="button" onClick={() => quickFill("admin", "admin123")}>
                  Администратор
                </button>
                <button type="button" onClick={() => quickFill("manager", "manager123")}>
                  Менеджер
                </button>
                <button type="button" onClick={() => quickFill("client", "client123")}>
                  Клиент
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
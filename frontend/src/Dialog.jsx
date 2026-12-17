import { createContext, useContext, useState } from "react";

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);

  function show(kind, title, text, withCancel) {
    return new Promise((resolve) => {
      setDialog({ kind, title, text, withCancel, resolve });
    });
  }

  function close(result) {
    dialog.resolve(result);
    setDialog(null);
  }

  return (
    <DialogContext.Provider
      value={{
        error: (text) => show("error", "Ошибка", text, false),
        info: (text) => show("info", "Информация", text, false),
        warning: (text) => show("warning", "Предупреждение", text, true),
      }}
    >
      {children}
      {dialog && (
        <div className="dialog-backdrop">
          <div className="dialog">
            <h2>{dialog.title}</h2>
            <p>{dialog.text}</p>
            <div className="dialog-buttons">
              {dialog.withCancel && <button onClick={() => close(false)}>Отмена</button>}
              <button className="accent" onClick={() => close(true)}>ОК</button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  return useContext(DialogContext);
}
import { useState } from "react";

export default function Logo({ size = 36 }) {
  const [broken, setBroken] = useState(false);

  if (broken) {
    return (
      <span className="logo-mark" style={{ width: size, height: size, fontSize: size * 0.5 }}>
        А
      </span>
    );
  }

  return (
    <img
      src="/logo.png"
      className="logo-img"
      style={{ height: size }}
      alt="АртПад"
      onError={() => setBroken(true)}
    />
  );
}
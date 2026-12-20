import { useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";
import CheckoutModal from "./CheckoutModal";

function ProductDetail({ user, product, onBack, onEdit, onDeleted }) {
  const dialog = useDialog();
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const isAdmin = user.role === "Администратор";
  const finalPrice = product.price * (1 - product.discount / 100);

  async function handleDelete() {
    const yes = await dialog.warning(
      `Удалить товар «${product.name}»? Отменить удаление будет нельзя.`
    );
    if (!yes) return;
    setBusy(true);
    try {
      await api(`/api/products/${product.id}`, { method: "DELETE" });
      onDeleted();
    } catch (error) {
      setBusy(false);
      await dialog.error(error.message);
    }
  }

  return (
    <div>
      <button className="back" onClick={onBack}>← Назад к каталогу</button>

      <div className="detail">
        <div>
          <img
            src={product.photo ? "/" + product.photo : "/picture.png"}
            className="detail-photo"
            alt={product.name}
          />
        </div>

        <div>
          <span className="eyebrow">{product.category}</span>
          <h1 className="detail-title">{product.name}</h1>
          <p className="detail-desc">{product.description}</p>

          <div className="detail-price-box">
            <div>
              <span className="stat-label">Цена</span>
              <div className="detail-price">
                {product.discount > 0 && (
                  <span className="price-old">{product.price.toFixed(2)} ₽</span>
                )}
                <span className="price-new">{finalPrice.toFixed(2)} ₽</span>
              </div>
            </div>
            <div>
              <span className="stat-label">На складе</span>
              <div className="detail-stock">{product.stock} {product.unit}</div>
            </div>
            <div>
              <span className="stat-label">Скидка</span>
              <div className="detail-stock">{product.discount} %</div>
            </div>
          </div>

          <div className="specs">
            <div className="specs-row"><span>ID товара</span><b>{product.id}</b></div>
            <div className="specs-row"><span>Производитель</span><b>{product.manufacturer}</b></div>
            <div className="specs-row"><span>Поставщик</span><b>{product.supplier}</b></div>
            <div className="specs-row"><span>Размер</span><b>{product.size} мм</b></div>
            <div className="specs-row"><span>Тип поверхности</span><b>{product.surface}</b></div>
            <div className="specs-row"><span>Толщина</span><b>{product.thickness} мм</b></div>
            <div className="specs-row"><span>Единица измерения</span><b>{product.unit}</b></div>
          </div>

          <div className="detail-actions">
            <button
              className="accent"
              disabled={product.stock === 0}
              onClick={() => setCheckout(true)}
            >
              {product.stock === 0 ? "Нет в наличии" : "Купить"}
            </button>
            {isAdmin && (
              <>
                <button onClick={() => onEdit(product)}>Редактировать</button>
                <button className="danger" onClick={handleDelete} disabled={busy}>
                  Удалить
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {checkout && (
        <CheckoutModal
          product={product}
          onClose={() => setCheckout(false)}
          onDone={() => {
            setCheckout(false);
            onBack();
          }}
        />
      )}
    </div>
  );
}

export default ProductDetail;
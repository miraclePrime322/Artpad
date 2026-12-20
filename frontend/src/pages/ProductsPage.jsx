import { useEffect, useState } from "react";
import { api } from "../api";
import { useDialog } from "../Dialog";
import CheckoutModal from "./CheckoutModal";

function ProductsPage({ user, onOpen, onAdd, onEdit }) {
  const dialog = useDialog();
  const [products, setProducts] = useState([]);
  const [lookups, setLookups] = useState(null);
  const [search, setSearch] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortMode, setSortMode] = useState("");
  const [checkoutProduct, setCheckoutProduct] = useState(null);

  const isAdmin = user.role === "Администратор";
  const hasTools = isAdmin || user.role === "Менеджер";

  async function loadData() {
    try {
      setProducts(await api("/api/products"));
      setLookups(await api("/api/lookups"));
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleDelete(event, product) {
    event.stopPropagation();
    const yes = await dialog.warning(
      `Удалить товар «${product.name}»? Отменить удаление будет нельзя.`
    );
    if (!yes) return;
    try {
      await api(`/api/products/${product.id}`, { method: "DELETE" });
      await loadData();
    } catch (error) {
      await dialog.error(error.message);
    }
  }

  const words = search.toLowerCase().split(" ").filter((word) => word !== "");
  const shown = products.filter((product) => {
    const text = [
      product.name,
      product.category,
      product.description,
      product.manufacturer,
      product.supplier,
      product.unit,
      product.size,
      product.surface,
    ].join(" ").toLowerCase();
    if (!words.every((word) => text.includes(word))) return false;
    if (supplierId !== "" && product.supplierId !== Number(supplierId)) return false;
    if (categoryId !== "" && product.categoryId !== Number(categoryId)) return false;
    return true;
  });

  if (sortMode !== "") {
    const [field, direction] = sortMode.split(":");
    const sign = direction === "asc" ? 1 : -1;
    shown.sort((a, b) => {
      if (field === "name") return a.name.localeCompare(b.name, "ru") * sign;
      return (a[field] - b[field]) * sign;
    });
  }

  const inStock = products.filter((product) => product.stock > 0).length;

  return (
    <div>
      <section className="hero">
        <div>
          <span className="eyebrow">ООО «АртПад» · коврики для компьютерной мыши</span>
          <h1>Каталог ковриков</h1>
          <p>
            {hasTools
              ? "Ищите, фильтруйте и сортируйте товары. Нажмите на карточку, чтобы открыть подробности."
              : "Нажмите на карточку, чтобы открыть подробности."}
          </p>
        </div>
        <div className="hero-stats">
          <div className="stat-pill">
            <span>Всего товаров</span>
            <b>{products.length}</b>
          </div>
          <div className="stat-pill">
            <span>В наличии</span>
            <b>{inStock}</b>
          </div>
        </div>
      </section>

      {hasTools && lookups && (
        <div className="toolbar">
          <input
            placeholder="Поиск по названию, описанию, производителю..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
            <option value="">Все поставщики</option>
            {lookups.suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
            ))}
          </select>
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="">Все категории</option>
            {lookups.categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
            <option value="">Без сортировки</option>
            <option value="name:asc">Наименование (А–Я)</option>
            <option value="name:desc">Наименование (Я–А)</option>
            <option value="price:asc">Цена (по возрастанию)</option>
            <option value="price:desc">Цена (по убыванию)</option>
            <option value="stock:asc">Количество (по возрастанию)</option>
            <option value="stock:desc">Количество (по убыванию)</option>
          </select>
          {isAdmin && (
            <button className="accent" onClick={onAdd}>+ Добавить товар</button>
          )}
        </div>
      )}

      {shown.length === 0 && <p className="empty">Товары не найдены.</p>}

      <div className="grid">
        {shown.map((product) => {
          let cardClass = "card";
          if (product.discount > 20) cardClass += " card-discount";
          if (product.stock === 0) cardClass += " card-empty";
          const finalPrice = product.price * (1 - product.discount / 100);

          return (
            <div key={product.id} className={cardClass} onClick={() => onOpen(product)}>
              <div className="card-photo-wrap">
                <img
                  src={product.photo ? "/" + product.photo : "/picture.png"}
                  className="card-photo"
                  alt={product.name}
                />
                <span className="card-cat">{product.category}</span>
                {product.discount > 0 && (
                  <span className="card-discount-tag">−{product.discount}%</span>
                )}
              </div>
              <div className="card-body">
                <div className="card-name">{product.name}</div>
                <div className="card-desc">{product.description}</div>
                <div className="card-specs">
                  {product.size} мм · {product.surface} · {product.thickness} мм
                </div>
                <div className="card-price">
                  {product.discount > 0 ? (
                    <>
                      <span className="price-old">{product.price.toFixed(2)} ₽</span>
                      <span className="price-new">{finalPrice.toFixed(2)} ₽</span>
                    </>
                  ) : (
                    <span className="price-new">{product.price.toFixed(2)} ₽</span>
                  )}
                </div>
                <div className="card-stock">
                  {product.stock === 0
                    ? "Нет в наличии"
                    : `В наличии: ${product.stock} ${product.unit}`}
                </div>
                <div className="card-actions">
                  {product.stock > 0 && (
                    <button
                      className="accent"
                      onClick={(event) => {
                        event.stopPropagation();
                        setCheckoutProduct(product);
                      }}
                    >
                      Купить
                    </button>
                  )}
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(product);
                    }}
                  >
                    Подробнее
                  </button>
                  {isAdmin && (
                    <>
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          onEdit(product);
                        }}
                      >
                        Изменить
                      </button>
                      <button className="danger" onClick={(event) => handleDelete(event, product)}>
                        Удалить
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {checkoutProduct && (
        <CheckoutModal
          product={checkoutProduct}
          onClose={() => setCheckoutProduct(null)}
          onDone={() => {
            setCheckoutProduct(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}

export default ProductsPage;
BEGIN;

CREATE TABLE roles (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    login TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role_id INTEGER NOT NULL REFERENCES roles(id)
);

CREATE TABLE product_lines (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE categories (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    line_id INTEGER NOT NULL REFERENCES product_lines(id)
);

CREATE TABLE manufacturers (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    country TEXT NOT NULL
);

CREATE TABLE suppliers (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    contact_person TEXT NOT NULL,
    phone TEXT NOT NULL
);

CREATE TABLE sizes (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE surface_types (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE products (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    description TEXT NOT NULL DEFAULT '',
    manufacturer_id INTEGER NOT NULL REFERENCES manufacturers(id),
    supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
    price REAL NOT NULL CHECK (price >= 0),
    unit TEXT NOT NULL DEFAULT 'шт',
    stock INTEGER NOT NULL CHECK (stock >= 0),
    discount INTEGER NOT NULL DEFAULT 0 CHECK (discount BETWEEN 0 AND 50),
    size_id INTEGER NOT NULL REFERENCES sizes(id),
    surface_type_id INTEGER NOT NULL REFERENCES surface_types(id),
    thickness INTEGER NOT NULL CHECK (thickness BETWEEN 1 AND 10),
    photo TEXT
);

CREATE TABLE order_statuses (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE pickup_points (
    id INTEGER PRIMARY KEY,
    city TEXT NOT NULL,
    address TEXT NOT NULL
);

CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    article TEXT NOT NULL UNIQUE,
    status_id INTEGER NOT NULL REFERENCES order_statuses(id),
    pickup_point_id INTEGER NOT NULL REFERENCES pickup_points(id),
    order_date TEXT NOT NULL,
    issue_date TEXT
);

CREATE TABLE order_items (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0)
);

INSERT INTO roles (id, name) VALUES (1, 'Администратор'), (2, 'Менеджер'), (3, 'Клиент');

INSERT INTO users (login, password, full_name, role_id) VALUES
('admin', 'admin123', 'Коваленко Павел Дмитриевич', 1),
('manager', 'manager123', 'Белова Ирина Сергеевна', 2),
('client', 'client123', 'Орлов Дмитрий Алексеевич', 3);

INSERT INTO product_lines (id, name) VALUES (1, 'Игры'), (2, 'Аниме'), (3, 'Классика');

INSERT INTO categories (id, name, line_id) VALUES
(1, 'Dota 2', 1), (2, 'CS2', 1), (3, 'Apex Legends', 1),
(4, 'Токийский гуль', 2), (5, 'Магическая битва', 2),
(6, 'Клинок, рассекающий демонов', 2), (7, 'Наруто', 2),
(8, 'Блич', 2), (9, 'One Piece', 2), (10, 'Классика', 3);

INSERT INTO manufacturers (id, name, country) VALUES
(1, 'ПринтМат', 'Россия'), (2, 'DeskArt', 'Китай'), (3, 'PadFactory', 'Южная Корея');

INSERT INTO suppliers (id, name, contact_person, phone) VALUES
(1, 'ООО «ГеймСнаб»', 'Кузнецов Олег', '+7 (900) 111-22-33'),
(2, 'ООО «АнимеОпт»', 'Миронова Анна', '+7 (900) 444-55-66'),
(3, 'ИП Крылов', 'Крылов Павел', '+7 (900) 777-88-99');

INSERT INTO sizes (id, name) VALUES (1, '300×250'), (2, '450×400'), (3, '900×400'), (4, '1200×600');
INSERT INTO surface_types (id, name) VALUES (1, 'Speed'), (2, 'Control'), (3, 'Гибрид');

INSERT INTO products (name, category_id, description, manufacturer_id, supplier_id, price, stock, discount, size_id, surface_type_id, thickness, photo) VALUES
('Коврик «Dota 2 — Ancient»', 1, 'Тёмно-красный коврик с орнаментом и силуэтом', 1, 1, 1890.00, 14, 10, 3, 1, 4, 'images/img_001.jpg'),
('Коврик «Dota 2 — Radiant»', 1, 'Зелёно-золотой коврик с растительным орнаментом', 1, 1, 1290.50, 8, 0, 2, 2, 3, 'images/img_002.jpg'),
('Коврик «CS2 — Tactical»', 2, 'Песочно-чёрная гамма, рисунок мишени', 2, 1, 1990.00, 5, 25, 3, 2, 4, 'images/img_003.jpg'),
('Коврик «CS2 — Dust»', 2, 'Большой коврик на весь стол, пустынный фон', 2, 1, 3490.00, 0, 15, 4, 1, 5, 'images/img_004.jpg'),
('Коврик «Apex Legends — Drop»', 3, 'Оранжево-бирюзовый градиент', 3, 1, 1790.00, 20, 0, 3, 1, 4, 'images/img_005.jpg'),
('Коврик «Apex Legends — Squad»', 3, 'Геометрические фигуры', 3, 1, 1190.00, 11, 30, 2, 3, 3, 'images/img_006.jpg'),
('Коврик «Токийский гуль — Маска»', 4, 'Чёрно-красный коврик с силуэтом маски', 1, 2, 1250.00, 9, 5, 2, 1, 3, 'images/img_007.jpg'),
('Коврик «Токийский гуль — Кагура»', 4, 'Красный орнамент на тёмном фоне', 1, 2, 1850.00, 0, 0, 3, 2, 4, 'images/img_008.jpg'),
('Коврик «Магическая битва — Печать»', 5, 'Тёмно-синий знак-печать', 2, 2, 1950.00, 7, 22, 3, 1, 4, 'images/img_009.jpg'),
('Коврик «Классика — Чёрный»', 10, 'Однотонный чёрный коврик', 1, 3, 890.00, 30, 0, 3, 2, 3, NULL);

INSERT INTO order_statuses (id, name) VALUES
(1, 'Новый'), (2, 'В производстве'), (3, 'Готов к выдаче'), (4, 'Выдан'), (5, 'Отменён');

INSERT INTO pickup_points (id, city, address) VALUES
(1, 'Москва', 'ул. Тверская, 12'),
(2, 'Казань', 'ул. Баумана, 5'),
(3, 'Екатеринбург', 'пр. Ленина, 40');

INSERT INTO orders (id, article, status_id, pickup_point_id, order_date, issue_date) VALUES
(1, 'ORD-0001', 4, 1, '2026-11-02', '2026-11-09'),
(2, 'ORD-0002', 2, 2, '2026-11-20', NULL),
(3, 'ORD-0003', 1, 3, '2026-12-05', NULL);

INSERT INTO order_items (order_id, product_id, quantity) VALUES
(1, 1, 1), (1, 7, 2), (2, 3, 1), (3, 5, 1), (3, 9, 1);

COMMIT;
```
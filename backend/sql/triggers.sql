-- =========================================================================
-- Automatic inventory triggers
-- Run this AFTER the SQLAlchemy tables have been created (see init_db.py)
-- =========================================================================

-- 1. When a purchase item is inserted -> increase stock + log movement
CREATE OR REPLACE FUNCTION fn_purchase_item_stock_in()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE products
    SET quantity = quantity + NEW.quantity
    WHERE id = NEW.product_id;

    INSERT INTO stock_movements (product_id, movement_type, quantity, reference, movement_date)
    VALUES (NEW.product_id, 'IN', NEW.quantity,
            'Purchase #' || NEW.purchase_id, now());

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_purchase_item_stock_in ON purchase_items;
CREATE TRIGGER trg_purchase_item_stock_in
AFTER INSERT ON purchase_items
FOR EACH ROW EXECUTE FUNCTION fn_purchase_item_stock_in();


-- 2. When a sale item is inserted -> validate stock, decrease stock + log movement
CREATE OR REPLACE FUNCTION fn_sale_item_stock_out()
RETURNS TRIGGER AS $$
DECLARE
    current_qty INT;
    prod_name VARCHAR;
BEGIN
    SELECT quantity, product_name INTO current_qty, prod_name
    FROM products WHERE id = NEW.product_id
    FOR UPDATE;

    IF current_qty IS NULL THEN
        RAISE EXCEPTION 'Product % does not exist', NEW.product_id;
    END IF;

    IF current_qty < NEW.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for %: available %, requested %',
            prod_name, current_qty, NEW.quantity;
    END IF;

    UPDATE products
    SET quantity = quantity - NEW.quantity
    WHERE id = NEW.product_id;

    INSERT INTO stock_movements (product_id, movement_type, quantity, reference, movement_date)
    VALUES (NEW.product_id, 'OUT', NEW.quantity,
            'Sale #' || NEW.sale_id, now());

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sale_item_stock_out ON sale_items;
CREATE TRIGGER trg_sale_item_stock_out
BEFORE INSERT ON sale_items
FOR EACH ROW EXECUTE FUNCTION fn_sale_item_stock_out();

-- Note: the stock decrease itself happens inside the BEFORE INSERT trigger function
-- (via the UPDATE statement) so that the insufficient-stock check and the
-- decrement happen atomically in the same row lock before the sale_item row commits.


-- 3. When a purchase item is deleted (e.g. purchase edited) -> reverse stock increase
CREATE OR REPLACE FUNCTION fn_purchase_item_stock_reverse()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE products
    SET quantity = quantity - OLD.quantity
    WHERE id = OLD.product_id;

    INSERT INTO stock_movements (product_id, movement_type, quantity, reference, movement_date)
    VALUES (OLD.product_id, 'OUT', OLD.quantity,
            'Purchase item removed (Purchase #' || OLD.purchase_id || ')', now());

    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_purchase_item_stock_reverse ON purchase_items;
CREATE TRIGGER trg_purchase_item_stock_reverse
AFTER DELETE ON purchase_items
FOR EACH ROW EXECUTE FUNCTION fn_purchase_item_stock_reverse();


-- 4. When a sale item is deleted (e.g. sale cancelled at line level) -> restore stock
CREATE OR REPLACE FUNCTION fn_sale_item_stock_restore()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE products
    SET quantity = quantity + OLD.quantity
    WHERE id = OLD.product_id;

    INSERT INTO stock_movements (product_id, movement_type, quantity, reference, movement_date)
    VALUES (OLD.product_id, 'IN', OLD.quantity,
            'Sale item reversed (Sale #' || OLD.sale_id || ')', now());

    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sale_item_stock_restore ON sale_items;
CREATE TRIGGER trg_sale_item_stock_restore
AFTER DELETE ON sale_items
FOR EACH ROW EXECUTE FUNCTION fn_sale_item_stock_restore();

-- Full-sale and full-purchase cancellations (status flip, no row deletion) are
-- handled in the FastAPI layer (see routers/sales.py and routers/purchases.py)
-- so that the sale/purchase record and its line items remain in history for
-- reporting, while stock is compensated with explicit stock_movements rows.

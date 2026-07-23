-- =========================================================================
-- Reporting views
-- =========================================================================

-- Current stock summary
CREATE OR REPLACE VIEW vw_current_stock AS
SELECT
    p.id AS product_id,
    p.product_name,
    p.barcode,
    c.category_name,
    p.quantity,
    p.reorder_level,
    p.cost_price,
    p.selling_price,
    (p.quantity * p.cost_price) AS stock_value_at_cost,
    (p.quantity * p.selling_price) AS stock_value_at_selling
FROM products p
LEFT JOIN categories c ON c.id = p.category_id;

-- Stock valuation (overall totals)
CREATE OR REPLACE VIEW vw_stock_valuation AS
SELECT
    COALESCE(SUM(quantity * cost_price), 0) AS total_value_at_cost,
    COALESCE(SUM(quantity * selling_price), 0) AS total_value_at_selling,
    COALESCE(SUM(quantity), 0) AS total_units
FROM products
WHERE is_active = TRUE;

-- Low stock report
CREATE OR REPLACE VIEW vw_low_stock AS
SELECT p.id AS product_id, p.product_name, p.barcode, c.category_name,
       p.quantity, p.reorder_level
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
WHERE p.quantity > 0 AND p.quantity <= p.reorder_level AND p.is_active = TRUE;

-- Out of stock report
CREATE OR REPLACE VIEW vw_out_of_stock AS
SELECT p.id AS product_id, p.product_name, p.barcode, c.category_name
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
WHERE p.quantity <= 0 AND p.is_active = TRUE;

-- Sales summary (per sale, with item counts)
CREATE OR REPLACE VIEW vw_sales_summary AS
SELECT
    s.id AS sale_id,
    s.sale_date,
    cu.customer_name,
    s.payment_method,
    s.discount,
    s.total_amount,
    s.status,
    COUNT(si.id) AS item_count,
    COALESCE(SUM(si.quantity), 0) AS units_sold
FROM sales s
LEFT JOIN customers cu ON cu.id = s.customer_id
LEFT JOIN sale_items si ON si.sale_id = s.id
GROUP BY s.id, cu.customer_name;

-- Purchase summary
CREATE OR REPLACE VIEW vw_purchase_summary AS
SELECT
    pu.id AS purchase_id,
    pu.purchase_date,
    su.supplier_name,
    pu.total_amount,
    pu.status,
    COUNT(pi.id) AS item_count,
    COALESCE(SUM(pi.quantity), 0) AS units_purchased
FROM purchases pu
LEFT JOIN suppliers su ON su.id = pu.supplier_id
LEFT JOIN purchase_items pi ON pi.purchase_id = pu.id
GROUP BY pu.id, su.supplier_name;

-- Daily sales
CREATE OR REPLACE VIEW vw_daily_sales AS
SELECT
    date_trunc('day', sale_date)::date AS sale_day,
    COUNT(*) AS number_of_sales,
    COALESCE(SUM(total_amount), 0) AS total_revenue
FROM sales
WHERE status = 'completed'
GROUP BY date_trunc('day', sale_date)
ORDER BY sale_day DESC;

-- Monthly sales
CREATE OR REPLACE VIEW vw_monthly_sales AS
SELECT
    date_trunc('month', sale_date)::date AS sale_month,
    COUNT(*) AS number_of_sales,
    COALESCE(SUM(total_amount), 0) AS total_revenue
FROM sales
WHERE status = 'completed'
GROUP BY date_trunc('month', sale_date)
ORDER BY sale_month DESC;

-- Profit report (per sale line: selling price vs. product cost price)
CREATE OR REPLACE VIEW vw_profit_report AS
SELECT
    s.id AS sale_id,
    s.sale_date,
    p.id AS product_id,
    p.product_name,
    si.quantity,
    si.price AS sold_price,
    p.cost_price,
    (si.price - p.cost_price) * si.quantity AS profit
FROM sale_items si
JOIN sales s ON s.id = si.sale_id
JOIN products p ON p.id = si.product_id
WHERE s.status = 'completed';

-- Best-selling products
CREATE OR REPLACE VIEW vw_best_selling_products AS
SELECT
    p.id AS product_id,
    p.product_name,
    SUM(si.quantity) AS total_units_sold,
    SUM(si.quantity * si.price) AS total_revenue
FROM sale_items si
JOIN sales s ON s.id = si.sale_id
JOIN products p ON p.id = si.product_id
WHERE s.status = 'completed'
GROUP BY p.id, p.product_name
ORDER BY total_units_sold DESC;

-- Supplier purchase history
CREATE OR REPLACE VIEW vw_supplier_purchase_history AS
SELECT
    su.id AS supplier_id,
    su.supplier_name,
    pu.id AS purchase_id,
    pu.purchase_date,
    pu.total_amount,
    pu.status
FROM suppliers su
JOIN purchases pu ON pu.supplier_id = su.id
ORDER BY pu.purchase_date DESC;

-- Customer purchase history
CREATE OR REPLACE VIEW vw_customer_purchase_history AS
SELECT
    cu.id AS customer_id,
    cu.customer_name,
    s.id AS sale_id,
    s.sale_date,
    s.total_amount,
    s.status
FROM customers cu
JOIN sales s ON s.customer_id = cu.id
ORDER BY s.sale_date DESC;

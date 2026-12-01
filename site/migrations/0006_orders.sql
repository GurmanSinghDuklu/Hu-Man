-- Orders from the checkout (/get-started/, worker/accounts/orders.js). An order is a project that
-- carries its selection: nothing is paid when it is placed (the total is "to pay later").
--   order_ref      the reference the customer and the team quote, e.g. HM-7K3QF2
--   order_options  JSON: { service, concept?, tier?, addons[], express, directionId?, onePence, yearPence }
--   ordered_at     when it was placed (ms)
-- A portfolio order is a kind='request' project; a brand identity order is kind='brand' (type
-- 'custom', since the type column's list is fixed) whose brief uses the 'brand' questions.
ALTER TABLE projects ADD COLUMN order_ref TEXT;
ALTER TABLE projects ADD COLUMN order_options TEXT;
ALTER TABLE projects ADD COLUMN ordered_at INTEGER;
CREATE UNIQUE INDEX projects_order_ref ON projects (order_ref) WHERE order_ref IS NOT NULL;

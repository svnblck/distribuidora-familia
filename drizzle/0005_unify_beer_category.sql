-- Unify category names without changing product prices or other business fields.
UPDATE products SET category = 'Cerveja Gelada', revision = revision + 1
WHERE lower(trim(category)) IN ('cerveja', 'cervejas', 'cerveja gelada')
AND category <> 'Cerveja Gelada';

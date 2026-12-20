-- Храним денежные суммы в целых центах, чтобы исключить ошибки DOUBLE PRECISION.
ALTER TABLE "transactions"
ALTER COLUMN "amount" TYPE BIGINT
USING ROUND("amount"::numeric * 100)::BIGINT;

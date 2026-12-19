CREATE TABLE IF NOT EXISTS "user_monthly_usage" (
	"user_id" text NOT NULL,
	"month" text NOT NULL,
	"premium_used" boolean DEFAULT false NOT NULL,
	CONSTRAINT "user_monthly_usage_user_id_month_pk" PRIMARY KEY("user_id","month")
);

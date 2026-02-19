-- ユーザーテーブル
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  balance NUMERIC DEFAULT 200000,
  coins NUMERIC DEFAULT 0,
  initial_balance NUMERIC DEFAULT 200000,
  principal_amount NUMERIC DEFAULT 200000,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 市場状態テーブル
CREATE TABLE market_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  current_price NUMERIC NOT NULL,
  is_paused BOOLEAN DEFAULT FALSE,
  update_interval INTEGER DEFAULT 10000,
  volatility_table JSONB,
  last_updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 初期データ挿入
INSERT INTO market_state (id, current_price, is_paused, update_interval)
VALUES (1, 10000, FALSE, 10000);

-- 取引履歴テーブル
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  type TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  price NUMERIC,
  total NUMERIC NOT NULL,
  counterparty_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Realtime有効化（重要）
ALTER PUBLICATION supabase_realtime ADD TABLE market_state;
ALTER PUBLICATION supabase_realtime ADD TABLE transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE users;

-- RLS有効化と全許可ポリシー（シミュレーション用）
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable all for anon" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all for anon" ON market_state FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Enable all for anon" ON transactions FOR ALL USING (true) WITH CHECK (true);

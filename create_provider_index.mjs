import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 0
});

async function run() {
  console.log('Creating provider covering index (CONCURRENTLY - non-blocking)...');

  // A failed CONCURRENTLY build leaves an INVALID index that IF NOT EXISTS would skip.
  const leftover = await pool.query(`
    SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
    WHERE c.relname = 'idx_npi_month_paid_cov' AND NOT i.indisvalid
  `);
  if (leftover.rowCount > 0) {
    console.log('Dropping invalid idx_npi_month_paid_cov left by an earlier failed build...');
    await pool.query('DROP INDEX CONCURRENTLY idx_npi_month_paid_cov');
  }

  // Serves /api/provider/[npi]: getProviderByNPI reads its 1000 rows in
  // (claim_month DESC, total_paid DESC) order straight off the index, and
  // getMonthlySpendingByNPI becomes an index-only scan already grouped by month.
  await pool.query(`
    CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_npi_month_paid_cov
    ON medicaid_provider_spending (billing_provider_npi, claim_month DESC, total_paid DESC)
    INCLUDE (hcpcs_code, total_unique_beneficiaries, total_claims)
  `);
  console.log('Index created: idx_npi_month_paid_cov');

  // Index-only scans need an up-to-date visibility map; TRUNCATE false avoids
  // the exclusive lock VACUUM takes to trim empty trailing pages.
  await pool.query('VACUUM (ANALYZE, TRUNCATE false) medicaid_provider_spending');

  const indexes = await pool.query(`
    SELECT indexname, indexdef
    FROM pg_indexes
    WHERE tablename = 'medicaid_provider_spending'
  `);
  console.log('\nExisting indexes:');
  indexes.rows.forEach(i => console.log('  -', i.indexname));

  await pool.end();
}

run().catch(async (e) => {
  console.error(e);
  process.exitCode = 1;
  await pool.end();
});

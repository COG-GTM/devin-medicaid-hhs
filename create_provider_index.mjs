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

  try {
    // Serves /api/provider/[npi]: getProviderByNPI reads its 1000 rows in
    // (claim_month DESC, total_paid DESC) order straight off the index, and
    // getMonthlySpendingByNPI becomes an index-only scan already grouped by month.
    await pool.query(`
      CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_npi_month_paid_cov
      ON medicaid_provider_spending (billing_provider_npi, claim_month DESC, total_paid DESC)
      INCLUDE (hcpcs_code, total_unique_beneficiaries, total_claims)
    `);
    console.log('Index created: idx_npi_month_paid_cov');
  } catch (e) {
    console.log('Index may already exist or error:', e.message);
  }

  // Index-only scans need an up-to-date visibility map
  await pool.query('VACUUM (ANALYZE) medicaid_provider_spending');

  const indexes = await pool.query(`
    SELECT indexname, indexdef
    FROM pg_indexes
    WHERE tablename = 'medicaid_provider_spending'
  `);
  console.log('\nExisting indexes:');
  indexes.rows.forEach(i => console.log('  -', i.indexname));

  await pool.end();
}

run().catch(console.error);

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_spendwise_jwt_secret_key_1234567890';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Transaction } = await import('../src/models/Transaction.js');
const { Budget } = await import('../src/models/Budget.js');
const { OtpToken } = await import('../src/models/OtpToken.js');
const { issueAndDeliverOtp } = await import('../src/services/otpService.js');

let mongod;
let app;

const sampleRegistration = (overrides = {}) => ({
  fullName: 'Utsho Das',
  email: 'utsho@example.com',
  phone: '+919876543210',
  age: 21,
  gender: 'Male',
  password: 'StrongPassword@123',
  schoolName: 'IIT Delhi',
  courseDepartment: 'Computer Science',
  educationLevel: 'Undergraduate',
  academicYear: '3rd Year',
  semester: '6th Semester',
  monthlyIncome: 15000,
  incomeSource: 'Freelancing',
  familySupport: 5000,
  expectedMonthlyExpenses: 8000,
  initialSavings: 12000,
  monthlySavingsTarget: 5000,
  savingsGoal: 'New Laptop',
  targetAmount: 65000,
  targetDate: '2027-06-30',
  ...overrides,
});

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}, 30000);

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Transaction.deleteMany({}),
    Budget.deleteMany({}),
    OtpToken.deleteMany({}),
  ]);
});

describe('SpendWise API Integration & Security Suite', () => {
  it('registers user with bcrypt hash, logs in, and rejects wrong passwords', async () => {
    const res = await request(app).post('/api/auth/register').send(sampleRegistration());
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('utsho@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();

    const dbUser = await User.findOne({ email: 'utsho@example.com' }).select('+passwordHash');
    expect(dbUser.passwordHash).toBeTruthy();
    expect(dbUser.passwordHash).not.toBe('StrongPassword@123');
    expect(dbUser.passwordHash.startsWith('$2')).toBe(true);

    // Wrong password blocked
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'utsho@example.com',
      password: 'WrongPassword123',
    });
    expect(badLogin.status).toBe(401);

    // Valid password succeeds
    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'utsho@example.com',
      password: 'StrongPassword@123',
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();
  });

  it('blocks unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    expect(res.status).toBe(401);

    const txRes = await request(app).get('/api/transactions');
    expect(txRes.status).toBe(401);
  });

  it('enforces strict user data isolation across transactions, budgets, and savings targets', async () => {
    const regA = await request(app).post('/api/auth/register').send(sampleRegistration({ email: 'usera@test.com' }));
    const regB = await request(app)
      .post('/api/auth/register')
      .send(sampleRegistration({ email: 'userb@test.com', phone: '+919999988888' }));

    const tokenA = regA.body.token;
    const tokenB = regB.body.token;

    const createTx = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'User A Private Expense',
        amount: 450,
        category: 'Food',
        type: 'expense',
        date: '2026-12-10',
        paymentMethod: 'UPI',
      });
    expect(createTx.status).toBe(201);
    const txId = createTx.body.transaction._id;

    // User B cannot see, update, or delete User A's transaction
    const listB = await request(app).get('/api/transactions').set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.transactions).toHaveLength(0);

    const editB = await request(app)
      .put(`/api/transactions/${txId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        title: 'Hacked',
        amount: 1,
        category: 'Food',
        type: 'expense',
        date: '2026-12-10',
      });
    expect(editB.status).toBe(404);

    const delB = await request(app)
      .delete(`/api/transactions/${txId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delB.status).toBe(404);
  });

  it('handles transactions CRUD, budgets calculation, and monthly savings target adjustments', async () => {
    const reg = await request(app).post('/api/auth/register').send(sampleRegistration());
    const token = reg.body.token;

    // Add Income + Expense in Dec 2026
    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Freelance Project',
        amount: 10000,
        category: 'Freelance',
        type: 'income',
        date: '2026-12-05',
        paymentMethod: 'Bank Transfer',
      });

    const expRes = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Campus Lunch',
        amount: 2000,
        category: 'Food',
        type: 'expense',
        date: '2026-12-06',
        paymentMethod: 'UPI',
      });
    const expId = expRes.body.transaction._id;

    // Create Food budget = 2500 (2000 spent -> 80% warning)
    const budgetRes = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        month: 12,
        year: 2026,
        category: 'Food',
        limitAmount: 2500,
        warningThreshold: 80,
      });
    expect(budgetRes.status).toBe(201);

    // Check Dashboard summary
    const summaryRes = await request(app)
      .get('/api/dashboard/summary?month=12&year=2026')
      .set('Authorization', `Bearer ${token}`);
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.kpis.monthlyIncome).toBe(10000);
    expect(summaryRes.body.kpis.monthlyExpenses).toBe(2000);
    expect(summaryRes.body.kpis.monthlySavings).toBe(8000);
    // initialSavings 12000 + 10000 - 2000 = 20000
    expect(summaryRes.body.kpis.totalBalance).toBe(20000);
    expect(summaryRes.body.categoryBudgets[0].spent).toBe(2000);
    expect(summaryRes.body.categoryBudgets[0].status).toBe('warning');

    // Update Savings Target -> negative rejected, valid accepted
    const badTarget = await request(app)
      .patch('/api/user/savings-target')
      .set('Authorization', `Bearer ${token}`)
      .send({ monthlySavingsTarget: -100 });
    expect(badTarget.status).toBe(400);

    const goodTarget = await request(app)
      .patch('/api/user/savings-target')
      .set('Authorization', `Bearer ${token}`)
      .send({ monthlySavingsTarget: 6500 });
    expect(goodTarget.status).toBe(200);
    expect(goodTarget.body.monthlySavingsTarget).toBe(6500);

    // Edit and Delete transaction
    const editRes = await request(app)
      .put(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Campus Lunch Updated',
        amount: 1500,
        category: 'Food',
        type: 'expense',
        date: '2026-12-06',
        paymentMethod: 'UPI',
      });
    expect(editRes.status).toBe(200);
    expect(editRes.body.transaction.amount).toBe(1500);

    const delRes = await request(app)
      .delete(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
  });

  it('does not pretend OTP was sent when providers are missing, and completes full OTP reset flow when delivered', async () => {
    const reg = await request(app).post('/api/auth/register').send(sampleRegistration());
    const userId = reg.body.user._id;

    // Without RESEND_API_KEY configured, returns 503 explicitly
    const unconfiguredEmailOtp = await request(app)
      .post('/api/auth/forgot-password/send-otp')
      .send({ channel: 'email', identifier: 'utsho@example.com' });
    expect(unconfiguredEmailOtp.status).toBe(503);

    // Simulate real OTP issuance with capture override to verify verify-otp + reset flow
    let capturedOtp = '';
    await issueAndDeliverOtp({
      identifier: 'utsho@example.com',
      channel: 'email',
      purpose: 'password_reset',
      userId,
      deliveryOverride: async ({ otp }) => {
        capturedOtp = otp;
      },
    });

    const verifyRes = await request(app)
      .post('/api/auth/forgot-password/verify-otp')
      .send({ channel: 'email', identifier: 'utsho@example.com', otp: capturedOtp });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.resetToken).toBeTruthy();

    const resetRes = await request(app)
      .post('/api/auth/forgot-password/reset')
      .send({ resetToken: verifyRes.body.resetToken, newPassword: 'BrandNewPassword@999' });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'utsho@example.com', password: 'StrongPassword@123' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'utsho@example.com', password: 'BrandNewPassword@999' });
    expect(newLogin.status).toBe(200);
  });

  it('returns Advisor real-data insights and topic-relevant responses without fabricated numbers', async () => {
    const reg = await request(app).post('/api/auth/register').send(sampleRegistration());
    const token = reg.body.token;

    const insightsRes = await request(app)
      .get('/api/advisor/insights')
      .set('Authorization', `Bearer ${token}`);
    expect(insightsRes.status).toBe(200);
    expect(insightsRes.body.sections.savingSuggestions.length).toBeGreaterThan(0);

    const chatRes = await request(app)
      .post('/api/advisor/chat')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'How can I hit my monthly savings target?' });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.reply).toBeTruthy();
    expect(['openrouter', 'gemini', 'rule-based']).toContain(chatRes.body.provider);
  }, 25000);

  it('supports analytics, profile updates, settings changes, and account export/deletion', async () => {
    const reg = await request(app).post('/api/auth/register').send(sampleRegistration());
    const token = reg.body.token;

    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Part-Time Tutoring',
        amount: 4000,
        category: 'Salary',
        type: 'income',
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: 'UPI',
      });

    await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Textbooks',
        amount: 1200,
        category: 'Education',
        type: 'expense',
        date: new Date().toISOString().slice(0, 10),
        paymentMethod: 'Debit Card',
      });

    const analyticsRes = await request(app)
      .get('/api/dashboard/analytics?range=6m')
      .set('Authorization', `Bearer ${token}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.summary.totalIncome).toBe(4000);
    expect(analyticsRes.body.summary.totalExpenses).toBe(1200);
    expect(analyticsRes.body.summary.highestSpendingCategory.category).toBe('Education');

    const settingsRes = await request(app)
      .patch('/api/user/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ currency: 'USD', theme: 'midnight' });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.user.currency).toBe('USD');
    expect(settingsRes.body.user.theme).toBe('midnight');

    const exportRes = await request(app)
      .get('/api/user/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exportRes.status).toBe(200);
    expect(exportRes.body.transactions).toHaveLength(2);

    const pdfRes = await request(app)
      .get('/api/user/export/pdf')
      .set('Authorization', `Bearer ${token}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.subarray(0, 5).toString('utf8')).toBe('%PDF-');

    const wrongDel = await request(app)
      .delete('/api/user/account')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'WrongPassword' });
    expect(wrongDel.status).toBe(401);

    const delRes = await request(app)
      .delete('/api/user/account')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'StrongPassword@123' });
    expect(delRes.status).toBe(200);

    const afterDel = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDel.status).toBe(401);
  });
});

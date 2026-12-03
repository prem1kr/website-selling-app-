import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Order from '../../../../lib/db/models/Order';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller'])) {
      return NextResponse.json(
        { error: 'Seller access required.' },
        { status: user ? 403 : 401 },
      );
    }

    const now = new Date();
    const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const sellerFilter = { sellerId: user._id };
    const [totals, pendingTotals, monthlyVolume, recentPaidOrders] = await Promise.all([
      Order.aggregate([
        { $match: { ...sellerFilter, status: 'paid' } },
        {
          $group: {
            _id: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            revenue: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { ...sellerFilter, status: 'pending' } },
        {
          $group: {
            _id: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            amount: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { ...sellerFilter, status: 'paid', createdAt: { $gte: firstMonth } } },
        {
          $group: {
            _id: {
              month: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
              currency: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            },
            amount: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
        { $sort: { '_id.month': 1, '_id.currency': 1 } },
      ]),
      Order.find({ ...sellerFilter, status: 'paid' })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('productTitle amount currency createdAt')
        .lean(),
    ]);

    const monthly = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + index, 1));
      const key = date.toISOString().slice(0, 7);
      const monthEntries = monthlyVolume.filter((entry) => entry._id.month === key);
      return {
        key,
        label: new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(date),
        amountsByCurrency: monthEntries.map((entry) => ({ currency: entry._id.currency, amount: entry.amount })),
        sales: monthEntries.reduce((total, entry) => total + entry.sales, 0),
      };
    });

    return NextResponse.json({
      data: {
        revenueByCurrency: totals.map((entry) => ({ currency: entry._id, amount: entry.revenue })),
        sales: totals.reduce((total, entry) => total + entry.sales, 0),
        pendingPayments: {
          amountsByCurrency: pendingTotals.map((entry) => ({ currency: entry._id, amount: entry.amount })),
          sales: pendingTotals.reduce((total, entry) => total + entry.sales, 0),
        },
        recentPaidOrders: recentPaidOrders.map((order) => ({
          id: String(order._id),
          product: order.productTitle,
          amount: order.amount,
          currency: order.currency || 'USD',
          createdAt: order.createdAt,
        })),
        monthly,
      },
    });
  } catch (error) {
    console.error('Seller overview failed:', error);
    return NextResponse.json({ error: 'Unable to load seller overview.' }, { status: 500 });
  }
}

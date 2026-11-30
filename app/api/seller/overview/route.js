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
            _id: null,
            revenue: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { ...sellerFilter, status: 'pending' } },
        {
          $group: {
            _id: null,
            amount: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { ...sellerFilter, status: 'paid', createdAt: { $gte: firstMonth } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
            amount: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.find({ ...sellerFilter, status: 'paid' })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('productTitle amount createdAt')
        .lean(),
    ]);

    const volumeByMonth = new Map(monthlyVolume.map((month) => [month._id, month]));
    const monthly = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + index, 1));
      const key = date.toISOString().slice(0, 7);
      const month = volumeByMonth.get(key);
      return {
        key,
        label: new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(date),
        amount: month?.amount || 0,
        sales: month?.sales || 0,
      };
    });

    return NextResponse.json({
      data: {
        revenue: totals[0]?.revenue || 0,
        sales: totals[0]?.sales || 0,
        pendingPayments: {
          amount: pendingTotals[0]?.amount || 0,
          sales: pendingTotals[0]?.sales || 0,
        },
        recentPaidOrders: recentPaidOrders.map((order) => ({
          id: String(order._id),
          product: order.productTitle,
          amount: order.amount,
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

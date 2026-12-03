import { NextResponse } from 'next/server';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Order from '../../../../lib/db/models/Order';
import Product from '../../../../lib/db/models/Product';
import User from '../../../../lib/db/models/User';
import { serializeProduct } from '../../../../lib/db/serializers';

const PRODUCT_STATUSES = ['Draft', 'Review', 'Published', 'Rejected'];

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json(
        { error: 'Administrator access required.' },
        { status: user ? 403 : 401 },
      );
    }

    const now = new Date();
    const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const [paidVolume, monthlyVolume, productStatuses, pendingReviewCount, submissions, totalUsers, activeUsers, activeSellers] = await Promise.all([
      Order.aggregate([
        { $match: { status: 'paid' } },
        {
          $group: {
            _id: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            amount: { $sum: '$amount' },
          },
        },
      ]),
      Order.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: firstMonth } } },
        {
          $group: {
            _id: {
              month: { $dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' } },
              currency: { $toUpper: { $ifNull: ['$currency', 'USD'] } },
            },
            amount: { $sum: '$amount' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.month': 1, '_id.currency': 1 } },
      ]),
      Product.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Product.countDocuments({ status: 'Review' }),
      Product.find({ status: 'Review' }).sort({ createdAt: -1 }).limit(5),
      User.countDocuments({}),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'seller', isActive: true }),
    ]);

    const monthly = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + index, 1));
      const key = date.toISOString().slice(0, 7);
      const monthEntries = monthlyVolume.filter((entry) => entry._id.month === key);
      return {
        key,
        label: new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' }).format(date),
        amountsByCurrency: monthEntries.map((entry) => ({ currency: entry._id.currency, amount: entry.amount })),
        orders: monthEntries.reduce((total, entry) => total + entry.orders, 0),
      };
    });

    const statusCounts = Object.fromEntries(PRODUCT_STATUSES.map((status) => [status, 0]));
    for (const status of productStatuses) {
      if (Object.hasOwn(statusCounts, status._id)) statusCounts[status._id] = status.count;
    }

    return NextResponse.json({
      data: {
        revenue: {
          grossVolumeByCurrency: paidVolume.map((entry) => ({ currency: entry._id, amount: entry.amount })),
          monthly,
        },
        users: {
          total: totalUsers,
          active: activeUsers,
          activeSellers,
        },
        products: {
          statusCounts,
          pendingReviewCount,
          submissions: submissions.map(serializeProduct),
        },
      },
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    return NextResponse.json({ error: 'Unable to load admin overview.' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../lib/auth/session';
import Order from '../../../../lib/db/models/Order';
import Payout from '../../../../lib/db/models/Payout';
import { getPlatformSettings } from '../../../../lib/db/platform-settings';
import { hasVerifiedPayoutAccount } from '../../../../lib/payouts';
import { notifyAdmins } from '../../../../lib/notifications/create-notification';

export async function GET(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller'])) {
      return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
    }

    const now = new Date();
    const [settings, orders, payouts] = await Promise.all([
      getPlatformSettings(),
      Order.find({
        sellerId: user._id,
        status: 'paid',
        commissionRate: { $ne: null },
        currency: 'INR',
      })
        .sort({ paidAt: -1 })
        .limit(200)
        .select('productTitle amount commissionRate commissionAmount sellerShareBeforeFees payoutSchedule payoutAvailableAt payoutStatus razorpayTransferStatus refundLockId refundStatus refundedAmountPaise paidAt createdAt')
        .lean(),
      Payout.find({ sellerId: user._id })
        .sort({ requestedAt: -1 })
        .limit(100)
        .select('orderId productTitle grossAmount commissionRate commissionAmount estimatedAmount amount feeAmount taxAmount currency status error requestedAt processedAt razorpayTransferId')
        .lean(),
    ]);

    const eligibleOrders = orders.filter((order) => (
      order.payoutStatus === 'available'
      && !order.refundLockId
      && !(order.refundedAmountPaise > 0)
      && ['none', 'failed', undefined].includes(order.refundStatus)
      && order.payoutAvailableAt
      && order.payoutAvailableAt <= now
    ));
    const waitingOrders = orders.filter((order) => (
      order.payoutStatus === 'available'
      && !order.refundLockId
      && !(order.refundedAmountPaise > 0)
      && ['none', 'failed', undefined].includes(order.refundStatus)
      && order.payoutAvailableAt
      && order.payoutAvailableAt > now
    ));
    const payoutsByOrder = new Map();
    for (const payout of payouts) {
      if (!payoutsByOrder.has(String(payout.orderId))) {
        payoutsByOrder.set(String(payout.orderId), payout);
      }
    }
    const inProgressPayouts = payouts.filter((payout) => ['requested', 'processing', 'pending'].includes(payout.status));

    return NextResponse.json({
      data: {
        linkedAccountStatus: user.razorpayLinkedAccountStatus || '',
        linkedAccountApprovalStatus: user.razorpayLinkedAccountApprovalStatus || 'approved',
        linkedAccountMasked: user.razorpayLinkedAccountId
          ? `...${user.razorpayLinkedAccountId.slice(-4)}`
          : '',
        hasLinkedAccount: hasVerifiedPayoutAccount(user),
        commission: settings.commission,
        payoutSchedule: settings.payoutSchedule,
        summary: {
          availableSales: eligibleOrders.length,
          availableBeforeFees: eligibleOrders.reduce((total, order) => total + (order.sellerShareBeforeFees || 0), 0),
          waitingSales: waitingOrders.length,
          waitingBeforeFees: waitingOrders.reduce((total, order) => total + (order.sellerShareBeforeFees || 0), 0),
          inProgressBeforeFees: inProgressPayouts.reduce((total, payout) => total + payout.estimatedAmount, 0),
        },
        sales: orders.map((order) => ({
          id: String(order._id),
          productTitle: order.productTitle,
          grossAmount: order.amount,
          commissionRate: order.commissionRate,
          commissionAmount: order.commissionAmount,
          estimatedAmount: order.sellerShareBeforeFees,
          currency: order.currency,
          payoutSchedule: order.payoutSchedule,
          payoutAvailableAt: order.payoutAvailableAt,
          payoutStatus: order.payoutStatus,
          transferStatus: order.razorpayTransferStatus,
          paidAt: order.paidAt || order.createdAt,
          payout: (() => {
            const payout = payoutsByOrder.get(String(order._id));
            if (!payout) return null;
            return {
              status: payout.status,
              amount: payout.amount,
              feeAmount: payout.feeAmount,
              taxAmount: payout.taxAmount,
              error: payout.error,
              transferId: payout.razorpayTransferId,
            };
          })(),
        })),
        payouts: payouts.map((payout) => ({
          id: String(payout._id),
          orderId: String(payout.orderId),
          productTitle: payout.productTitle,
          grossAmount: payout.grossAmount,
          commissionAmount: payout.commissionAmount,
          estimatedAmount: payout.estimatedAmount,
          amount: payout.amount,
          feeAmount: payout.feeAmount,
          taxAmount: payout.taxAmount,
          currency: payout.currency,
          status: payout.status,
          error: payout.error,
          requestedAt: payout.requestedAt,
          processedAt: payout.processedAt,
          transferId: payout.razorpayTransferId,
        })),
      },
    });
  } catch (error) {
    console.error('Seller payouts load failed:', error);
    return NextResponse.json({ error: 'Unable to load seller payouts.' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller'])) {
      return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
    }

    const { linkedAccountId } = await request.json();
    if (typeof linkedAccountId !== 'string' || !/^acc_[A-Za-z0-9]+$/.test(linkedAccountId.trim())) {
      return NextResponse.json({ error: 'Enter a valid Razorpay Route linked-account ID.' }, { status: 400 });
    }

    user.razorpayLinkedAccountId = linkedAccountId.trim();
    user.razorpayLinkedAccountStatus = '';
    user.razorpayLinkedAccountApprovalStatus = 'pending';
    await user.save();

    return NextResponse.json({
      data: {
        linkedAccountStatus: user.razorpayLinkedAccountStatus,
        linkedAccountApprovalStatus: user.razorpayLinkedAccountApprovalStatus,
        linkedAccountMasked: `...${user.razorpayLinkedAccountId.slice(-4)}`,
      },
    });
  } catch (error) {
    console.error('Seller payout account submission failed:', error);
    return NextResponse.json({ error: 'Unable to submit the payout account for verification.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['seller'])) {
      return NextResponse.json({ error: 'Seller access required.' }, { status: user ? 403 : 401 });
    }
    if (!hasVerifiedPayoutAccount(user)) {
      return NextResponse.json({ error: 'Submit a Razorpay Route account and wait for administrator verification before requesting payouts.' }, { status: 409 });
    }

    const { orderId } = await request.json();
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: 'A valid sale is required.' }, { status: 400 });
    }

    const now = new Date();
    const currentOrder = await Order.findOne({
      _id: orderId,
      sellerId: user._id,
      status: 'paid',
      currency: 'INR',
      payoutStatus: 'available',
      payoutAvailableAt: { $lte: now },
    }).select('payoutStatus payoutId refundLockId refundStatus refundedAmountPaise').lean();
    if (!currentOrder) {
      return NextResponse.json({ error: 'This sale is not available for a payout request.' }, { status: 409 });
    }
    if (
    currentOrder.refundLockId
    || (currentOrder.refundedAmountPaise || 0) > 0
    || !['none', 'failed', undefined].includes(currentOrder.refundStatus)
    ) {
    return NextResponse.json({ error: 'This sale has a pending or completed refund and cannot be transferred.' }, { status: 409 });
    }
    const order = await Order.findOneAndUpdate(
      {
        _id: orderId,
        sellerId: user._id,
        status: 'paid',
        currency: 'INR',
        payoutStatus: 'available',
        payoutAvailableAt: { $lte: now },
        $or: [{ refundLockId: '' }, { refundLockId: { $exists: false } }],
        $and: [
          { $or: [{ refundedAmountPaise: 0 }, { refundedAmountPaise: { $exists: false } }] },
          { $or: [{ refundStatus: { $in: ['none', 'failed'] } }, { refundStatus: { $exists: false } }] },
        ],
      },
      { $set: { payoutStatus: 'requested' } },
      { new: true },
    );
    if (!order) {
      return NextResponse.json({ error: 'This sale is not available for a payout request.' }, { status: 409 });
    }

    try {
      const payout = await Payout.create({
        sellerId: user._id,
        orderId: order._id,
        productTitle: order.productTitle,
        grossAmount: order.amount,
        commissionRate: order.commissionRate,
        commissionAmount: order.commissionAmount,
        estimatedAmount: order.sellerShareBeforeFees,
        currency: order.currency,
      });
      const linked = await Order.updateOne(
        { _id: order._id, payoutStatus: 'requested' },
        { $set: { payoutId: payout._id } },
      );
      if (!linked.modifiedCount) {
        await Payout.deleteOne({ _id: payout._id });
        throw new Error('The sale could not be linked to the payout request.');
      }
      await notifyAdmins({
        type: 'payout_requested',
        title: 'Seller payout requested',
        message: `${order.productTitle} is awaiting payout approval.`,
        href: '/admin/payouts',
        dedupeKey: `payout-request:${payout._id}`,
      });
      return NextResponse.json({ data: { id: String(payout._id), status: payout.status } }, { status: 201 });
    } catch (error) {
      await Order.updateOne(
        { _id: order._id, payoutStatus: 'requested' },
        { $set: { payoutStatus: 'available', payoutId: currentOrder.payoutId || null } },
      );
      throw error;
    }
  } catch (error) {
    console.error('Seller payout request failed:', error);
    return NextResponse.json({ error: 'Unable to request this payout.' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '../../../../../../../lib/db/mongoose';
import { getCurrentUser, hasRole } from '../../../../../../../lib/auth/session';
import Refund from '../../../../../../../lib/db/models/Refund';

export async function POST(request, context) {
  try {
    await connectToDatabase();
    const user = await getCurrentUser(request);
    if (!hasRole(user, ['admin'])) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: user ? 403 : 401 });
    }

    const { refundId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(refundId)) {
      return NextResponse.json({ error: 'A valid refund is required.' }, { status: 400 });
    }
    const body = await request.json();
    const notes = typeof body?.notes === 'string' ? body.notes.trim() : '';
    if (!notes || notes.length > 500) {
      return NextResponse.json({ error: 'Enter seller-recovery review notes of 1–500 characters.' }, { status: 400 });
    }

    const refund = await Refund.findOneAndUpdate(
      { _id: refundId, status: 'processed', sellerRecoveryStatus: 'review_required' },
      {
        $set: {
          sellerRecoveryStatus: 'reviewed',
          sellerRecoveryNotes: notes,
          sellerRecoveryReviewedBy: user._id,
          sellerRecoveryReviewedAt: new Date(),
        },
      },
      { new: true },
    );
    if (!refund) {
      return NextResponse.json({ error: 'This refund is not awaiting seller-recovery review.' }, { status: 409 });
    }
    return NextResponse.json({
      data: {
        id: String(refund._id),
        sellerRecoveryStatus: refund.sellerRecoveryStatus,
        sellerRecoveryNotes: refund.sellerRecoveryNotes,
      },
    });
  } catch (error) {
    console.error('Seller recovery review update failed:', error);
    return NextResponse.json({ error: error.message || 'Unable to save seller-recovery review.' }, { status: 500 });
  }
}

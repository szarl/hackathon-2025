import { redirect } from 'next/navigation';
import { auth } from '@/services/supabase/server';
import SubscriptionStatus from '@/components/SubscriptionStatus';

export default async function SettingsPage({ params }: { params: { userId: string } }) {
  const { user } = await auth();

  if (!user) {
    redirect('/auth');
  }

  if (user.id !== (await params).userId) {
    redirect(`/${user.id}/settings`);
  }

  const name = user.identities?.[0]?.identity_data?.fullName;
  const email = user.email;
  const avatarUrl = user.user_metadata?.avatar_url;
  const createdAt = new Date(user.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className='relative box-border flex size-full flex-col content-stretch items-start gap-[32px] bg-[#f7f9f8] p-[24px]'>
      <div className='relative h-[44px] shrink-0'>
        <div className='relative box-border flex h-[44px] content-stretch items-center gap-[12px] border-0 border-solid border-[transparent] bg-clip-padding'>
          <div className='relative flex shrink-0 flex-col content-stretch items-start font-["Inter:Regular",_sans-serif] leading-[0] font-normal text-nowrap not-italic'>
            <div className='relative shrink-0 text-[16px] tracking-[-0.3125px] text-[#111111]'>
              <p className='leading-[24px] text-nowrap whitespace-pre'>Settings</p>
            </div>
            <div className='relative shrink-0 text-[14px] tracking-[-0.1504px] text-[#9aa3a7]'>
              <p className='leading-[20px] text-nowrap whitespace-pre'>Manage your account information</p>
            </div>
          </div>
        </div>
      </div>

      <div className='relative w-full shrink-0'>
        <div className='relative box-border flex w-full flex-col content-stretch items-start gap-[16px] border-0 border-solid border-[transparent] bg-clip-padding'>
          <div className='relative h-[24px] w-full shrink-0'>
            <div className='absolute top-[-0.5px] left-0 font-["Inter:Regular",_sans-serif] text-[16px] leading-[0] font-normal tracking-[-0.3125px] text-nowrap text-[#111111] not-italic'>
              <p className='leading-[24px] whitespace-pre'>Account Information</p>
            </div>
          </div>

          <div className='relative box-border flex w-full shrink-0 flex-col content-stretch items-center rounded-[12px] bg-white p-[24px]'>
            <div
              aria-hidden='true'
              className='pointer-events-none absolute inset-0 rounded-[12px] border border-solid border-[rgba(17,17,17,0.1)]'
            />

            <div className='relative flex w-full shrink-0 flex-col content-stretch items-center gap-[16px]'>
              <div className='relative h-[80px] w-[80px] shrink-0 rounded-full bg-gray-100'>
                {avatarUrl ? (
                  <img src={avatarUrl} alt='Profile' className='h-full w-full rounded-full object-cover' />
                ) : (
                  <div className='flex h-full w-full items-center justify-center rounded-full bg-blue-100'>
                    <svg className='h-8 w-8 text-blue-600' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth={2}
                        d='M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z'
                      />
                    </svg>
                  </div>
                )}
              </div>

              <div className='relative flex w-full shrink-0 flex-col content-stretch items-center gap-[8px]'>
                <div className='relative shrink-0 text-center font-["Inter:Medium",_sans-serif] text-[20px] leading-[0] font-medium tracking-[-0.4px] text-nowrap text-[#111111] not-italic'>
                  <p className='leading-[28px] whitespace-pre'>{name || 'User'}</p>
                </div>
                <div className='relative shrink-0 text-center font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#9aa3a7] not-italic'>
                  <p className='leading-[20px] whitespace-pre'>{email}</p>
                </div>
              </div>
            </div>

            <div className='relative mt-6 grid w-full shrink-0 grid-cols-1 gap-[16px] md:grid-cols-2'>
              <div className='relative flex shrink-0 flex-col content-stretch items-start gap-[4px] rounded-[8px] bg-gray-50 p-[12px]'>
                <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[12px] leading-[0] font-medium tracking-[-0.12px] text-nowrap text-[#9aa3a7] not-italic'>
                  <p className='leading-[16px] whitespace-pre'>USER ID</p>
                </div>
                <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                  <p className='leading-[20px] break-all'>{user.id}</p>
                </div>
              </div>

              <div className='relative flex shrink-0 flex-col content-stretch items-start gap-[4px] rounded-[8px] bg-gray-50 p-[12px]'>
                <div className='relative shrink-0 font-["Inter:Medium",_sans-serif] text-[12px] leading-[0] font-medium tracking-[-0.12px] text-nowrap text-[#9aa3a7] not-italic'>
                  <p className='leading-[16px] whitespace-pre'>ACCOUNT CREATED</p>
                </div>
                <div className='relative shrink-0 font-["Inter:Regular",_sans-serif] text-[14px] leading-[0] font-normal tracking-[-0.1504px] text-nowrap text-[#111111] not-italic'>
                  <p className='leading-[20px] whitespace-pre'>{createdAt}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Status */}
      <SubscriptionStatus userId={user.id} />
    </div>
  );
}

// File: app/reset-password/[token]/page.tsx
'use client';

import { useParams } from "next/navigation"
import { useLocaleRouter as useRouter } from "@/i18n/client"
import { resetPasswordSchema } from '@/schemas/auth.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import Link, { useT } from "@/i18n/client"
import AuthLayout from '@/components/Layout/AuthLayout/AuthLayout';
import FormWrapper from '@/components/ReusableUI/FormWrapper';
import FormInput from '@/components/ReusableUI/FormInput';
import { useResetPasswordMutation } from '@/redux/store/api/auth/authApi';
import { apiErrorMessage } from '@/lib/apiError';

export default function ResetPassword() {
  const [resetPassword] = useResetPasswordMutation();
  const router = useRouter();
  const { token } = useParams();
  const a = useT().auth;

  const handleSubmit = async (data: { password: string; confirmPassword: string }) => {
    try {
      await resetPassword({ token: token as string, password: data.password }).unwrap();
      toast.success(a.resetDone);
      router.push('/login');
    } catch (error) {
      toast.error(apiErrorMessage(error, a.resetFailed));
    }
  };

  return (
    <AuthLayout title={a.resetTitle}>
      <p className="text-center mb-6 text-sm text-gray-600">
        {a.enterNew}
      </p>
      <FormWrapper
        resolver={zodResolver(resetPasswordSchema)}
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {/* the eye is built into FormInput */}
        <FormInput name="password" label={a.newPassword} type="password" placeholder={a.enterNewPassword} required />
        <FormInput name="confirmPassword" label={a.confirmPassword} type="password" placeholder={a.confirmNew} required />
      </FormWrapper>
      <p className="text-center mt-4 text-sm">
        {a.backTo}{' '}
        <Link href="/login" className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline">
          {a.logIn}
        </Link>
      </p>
    </AuthLayout>
  );
}
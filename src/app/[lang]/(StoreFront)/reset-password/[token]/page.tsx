// File: app/reset-password/[token]/page.tsx
'use client';

import { useParams } from "next/navigation"
import { useLocaleRouter as useRouter } from "@/i18n/client"
import { resetPasswordSchema } from '@/schemas/auth.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import Link, { useT } from "@/i18n/client"
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import AuthLayout from '@/components/Layout/AuthLayout/AuthLayout';
import FormWrapper from '@/components/ReusableUI/FormWrapper';
import FormInput from '@/components/ReusableUI/FormInput';
import { useResetPasswordMutation } from '@/redux/store/api/auth/authApi';
import { apiErrorMessage } from '@/lib/apiError';

export default function ResetPassword() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
        <div className="relative">
          <FormInput
            name="password"
            label={a.newPassword}
            type={showPassword ? 'text' : 'password'}
            placeholder={a.enterNewPassword}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
            aria-label={showPassword ? a.hide : a.show}
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        <div className="relative">
          <FormInput
            name="confirmPassword"
            label={a.confirmPassword}
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder={a.confirmNew}
            required
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-9 text-gray-400 hover:text-gray-600"
            aria-label={showConfirmPassword ? a.hide : a.show}
          >
            {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </FormWrapper>
      <p className="text-center mt-4 text-sm">
        {a.backTo}{' '}
        <Link href="/login" className="text-indigo-600 font-semibold hover:underline">
          {a.logIn}
        </Link>
      </p>
    </AuthLayout>
  );
}
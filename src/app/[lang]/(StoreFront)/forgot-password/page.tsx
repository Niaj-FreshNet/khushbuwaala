'use client';

import { useForm, FormProvider } from 'react-hook-form';
import { forgotPasswordSchema } from '@/schemas/auth.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import Link, { useT } from "@/i18n/client"
import { Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import AuthLayout from '@/components/Layout/AuthLayout/AuthLayout';
import FormInput from '@/components/ReusableUI/FormInput';
import { useForgotPasswordMutation } from '@/redux/store/api/auth/authApi';
import { apiErrorMessage } from '@/lib/apiError';

export default function ForgotPassword() {
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
  const a = useT().auth;

  const methods = useForm<{ email: string }>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const handleSubmit = async (data: { email: string }) => {
    try {
      await forgotPassword(data).unwrap();
      toast.success(a.resetSent);
    } catch (error) {
      toast.error(apiErrorMessage(error, a.resetSendFailed));
    }
  };

  return (
    <AuthLayout
      title={a.resetTitle}
      subtitle={a.resetSubtitle}
    >
      <div className="w-full max-w-md mx-auto">
        <FormProvider {...methods}>
          <form
            onSubmit={methods.handleSubmit(handleSubmit)}
            className="space-y-4"
            noValidate
          >
            <FormInput
              name="email"
              label={a.registeredEmail}
              type="email"
              placeholder="your@email.com"
              required
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-stone-950 bg-linear-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-[0.99] transition-all shadow-md shadow-amber-500/20 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{a.sendingLink}</span>
                </>
              ) : (
                <>
                  <span>{a.sendLink}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </FormProvider>

        <div className="text-center mt-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm text-stone-400 hover:text-amber-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{a.backToLogin}</span>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
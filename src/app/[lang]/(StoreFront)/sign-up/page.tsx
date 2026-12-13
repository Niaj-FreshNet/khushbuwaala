'use client';

import { useLocaleRouter as useRouter } from "@/i18n/client"
import Link, { useT } from "@/i18n/client"
import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';

import { signUpSchema } from '@/schemas/auth.schema';
import { useRegisterMutation } from '@/redux/store/api/auth/authApi';
import { apiErrorMessage } from '@/lib/apiError';
import type { FieldErrors } from 'react-hook-form';
import AuthLayout from '@/components/Layout/AuthLayout/AuthLayout';
import FormInput from '@/components/ReusableUI/FormInput';
import { Checkbox } from '@/components/ui/checkbox';
import { Suspense } from 'react';
import SocialSignIn from '@/components/Modules/Auth/SocialSignIn';

export default function SignUp() {
  const [registerUser, { isLoading }] = useRegisterMutation();
  const router = useRouter();
  const t = useT();
  const a = t.auth;

  const methods = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      agree: false,
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = methods;

  const onSubmit = async (data: z.infer<typeof signUpSchema>) => {
    const { fullName, email, phone, password } = data;
    const name = fullName;

    try {
      await registerUser({ name, email, phone: phone?.trim() || undefined, password }).unwrap();
      toast.success(a.created);
      // back to where they came from after the code (only pages of this shop)
      const back = new URLSearchParams(window.location.search).get('redirect') ?? '';
      router.push(`/verify-email?email=${encodeURIComponent(email)}${/^\/(?![/\\])/.test(back) ? `&redirect=${encodeURIComponent(back)}` : ''}`);
    } catch (error) {
      toast.error(apiErrorMessage(error, a.signUpFailed));
    }
  };

  const onInvalid = (formErrors: FieldErrors<z.infer<typeof signUpSchema>>) => {
    const firstError = Object.values(formErrors)[0];
    if (firstError?.message) {
      toast.error(t.validation[String(firstError.message)] ?? String(firstError.message));
    }
  };

  return (
    <AuthLayout title={a.createAccount}>
      <div className="w-full max-w-md mx-auto">
        <div className="mb-5">
          <Suspense fallback={null}>
            <SocialSignIn />
          </Suspense>
        </div>
        <FormProvider {...methods}>
          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            className="space-y-4"
            noValidate
          >
            {/* Full Name */}
            <FormInput
              name="fullName"
              label={a.fullName}
              type="text"
              placeholder={a.enterFullName}
              required
            />

            {/* Email */}
            <FormInput
              name="email"
              label={a.yourEmail}
              type="email"
              placeholder="your@email.com"
              required
            />

            {/* Mobile: optional for now (no SMS yet); saved to the profile so it never has to be added again */}
            <FormInput
              name="phone"
              label={a.mobile}
              type="tel"
              placeholder="01XXXXXXXXX"
              helperText={a.mobileHint}
            />

            {/* Passwords (the eye is built into FormInput) */}
            <FormInput name="password" label={a.password} type="password" placeholder={a.enterPassword} required />
            <FormInput name="confirmPassword" label={a.confirmPassword} type="password" placeholder={a.confirmYourPassword} required />

            {/* Terms and Conditions Checkbox */}
            <div className="pt-2">
              <div className="flex items-start gap-2.5">
                <Controller
                  name="agree"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      id="agree"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      className="mt-px h-5! w-5! min-h-0! shrink-0 rounded-md border-stone-300 data-[state=checked]:bg-emerald-700 data-[state=checked]:border-emerald-700 data-[state=checked]:text-white cursor-pointer"
                    />
                  )}
                />

                <label
                  htmlFor="agree"
                  className="text-xs text-stone-600 leading-5 cursor-pointer select-none"
                >
                  {a.agree1}{' '}
                  <Link
                    href="/terms"
                    className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
                  >
                    {a.terms}
                  </Link>{' '}
                  {a.and}{' '}
                  <Link
                    href="/privacy"
                    className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
                  >
                    {a.privacy}
                  </Link>
                </label>
              </div>

              {errors.agree && (
                <p className="text-xs text-red-500 mt-1 pl-7.5">
                  {t.validation[errors.agree.message as string] ?? (errors.agree.message as string)}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-base font-semibold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] transition-all  disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{a.creating}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{a.createAccount}</span>
                </>
              )}
            </button>
          </form>
        </FormProvider>

        {/* Footer */}
        <p className="text-center mt-6 text-sm text-stone-500">
          {a.haveAccount}{' '}
          <Link
            href="/login"
            className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
          >
            {a.logIn}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
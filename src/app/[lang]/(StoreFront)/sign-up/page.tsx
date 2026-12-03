'use client';

import { useState } from 'react';
import { useLocaleRouter as useRouter } from "@/i18n/client"
import Link, { useT } from "@/i18n/client"
import { useForm, FormProvider, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { z } from 'zod';

import { signUpSchema } from '@/schemas/auth.schema';
import { useRegisterMutation } from '@/redux/store/api/auth/authApi';
import { apiErrorMessage } from '@/lib/apiError';
import type { FieldErrors } from 'react-hook-form';
import AuthLayout from '@/components/Layout/AuthLayout/AuthLayout';
import FormInput from '@/components/ReusableUI/FormInput';
import { Checkbox } from '@/components/ui/checkbox';

export default function SignUp() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerUser, { isLoading }] = useRegisterMutation();
  const router = useRouter();
  const t = useT();
  const a = t.auth;

  const methods = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: '',
      email: '',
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
    const { fullName, email, password } = data;
    const name = fullName;

    try {
      await registerUser({ name, email, password }).unwrap();
      toast.success(a.created);
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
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

            {/* Password */}
            <div className="relative">
              <FormInput
                name="password"
                label={a.password}
                type={showPassword ? 'text' : 'password'}
                placeholder={a.enterPassword}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                className="absolute right-3.5 top-6.5 sm:top-8.5 text-stone-400 hover:text-stone-700 transition-colors p-1"
                aria-label={showPassword ? a.hide : a.show}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {/* Confirm Password */}
            <div className="relative">
              <FormInput
                name="confirmPassword"
                label={a.confirmPassword}
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder={a.confirmYourPassword}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                tabIndex={-1}
                className="absolute right-3.5 top-6.5 sm:top-8.5 text-stone-400 hover:text-stone-700 transition-colors p-1"
                aria-label={
                  showConfirmPassword ? a.hide : a.show
                }
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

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
                      className="h-5.5! min-h-0! py-0 shrink-0 -mt-1 sm:-mt-1 rounded-full border-stone-300 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500 data-[state=checked]:text-white focus-visible:ring-1 focus-visible:ring-amber-500 cursor-pointer"
                    />
                  )}
                />

                <label
                  htmlFor="agree"
                  className="text-xs text-stone-600 leading-tight cursor-pointer select-none"
                >
                  {a.agree1}{' '}
                  <Link
                    href="/terms"
                    className="text-amber-600 hover:text-amber-700 font-medium hover:underline transition-colors"
                  >
                    {a.terms}
                  </Link>{' '}
                  {a.and}{' '}
                  <Link
                    href="/privacy"
                    className="text-amber-600 hover:text-amber-700 font-medium hover:underline transition-colors"
                  >
                    {a.privacy}
                  </Link>
                </label>
              </div>

              {errors.agree && (
                <p className="text-xs text-rose-500 mt-1 pl-6">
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
            className="text-blue-700 hover:text-blue-800 font-semibold hover:underline transition-colors"
          >
            {a.logIn}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
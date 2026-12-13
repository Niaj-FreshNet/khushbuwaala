'use client';

import { ChangeEvent, useId, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { cn } from '@/lib/utils';
import { useT } from '@/i18n/client';
import { Eye, EyeOff, LucideAlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';

interface FormInputProps {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'number'
    | 'email'
    | 'tel'
    | 'password'
    | 'select'
    | 'file'
    | 'checkbox'
    | 'radio'
    | 'textarea'
    | 'datetime-local';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  className?: string;
  inputClassName?: string;
  labelClassName?: string;
  onChange?: (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  accept?: string;
  multiple?: boolean;
  value?: string | number;
  disabled?: boolean;

  // ✅ optional pro upgrades (won't affect existing usages)
  helperText?: string;
  maxLength?: number;
  showCount?: boolean;
  rows?: number;
}

export default function FormInput({
  name,
  label,
  type = 'text',
  placeholder,
  required = false,
  options,
  className,
  inputClassName,
  labelClassName,
  onChange,
  accept,
  multiple = false,
  value,
  disabled = false,
  helperText,
  maxLength,
  showCount,
  rows,
}: FormInputProps) {
  const id = useId();
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    // keep your existing behavior (array for multiple, single file otherwise)
    setValue(name, multiple ? files : files.length > 0 ? files[0] : null, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  const fieldError = errors[name];
  const hasError = Boolean(fieldError);
  const t = useT();
  const validation = t.validation;
  // password fields get a show/hide eye, centred on the box itself (not measured from the label)
  const [reveal, setReveal] = useState(false);
  const rawMsg = typeof fieldError?.message === 'string' ? fieldError.message : undefined;
  // the form rules are written in English; show them in the page's language
  const errorMsg = rawMsg && (validation[rawMsg] ?? rawMsg);

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const currentLen =
          typeof field.value === 'string' ? field.value.length : 0;

        return (
          <FormItem className={cn('flex flex-col gap-2', className)}>
            {label && type !== 'checkbox' && type !== 'radio' && (
              <FormLabel
                className={cn('text-sm font-medium text-gray-700', labelClassName)}
              >
                {label} {required && <span className="text-red-500 ml-1">*</span>}
              </FormLabel>
            )}

            {type === 'password' ? (
              <div className="relative">
                <FormControl>
                  <Input
                    {...field}
                    id={id}
                    type={reveal ? 'text' : 'password'}
                    placeholder={placeholder}
                    value={value ?? field.value ?? ''}
                    disabled={disabled}
                    onChange={(e) => {
                      field.onChange(e);
                      onChange?.(e);
                    }}
                    className={cn(
                      'border border-gray-300 focus:ring-2 focus:ring-orange-500 pr-11',
                      hasError && 'border-red-500',
                      inputClassName
                    )}
                  />
                </FormControl>
                <button
                  type="button"
                  onClick={() => setReveal((v) => !v)}
                  aria-label={reveal ? t.auth.hide : t.auth.show}
                  aria-pressed={reveal}
                  className="absolute inset-y-0 right-0 flex min-h-0 w-11 items-center justify-center rounded-r-md text-gray-400 transition-colors hover:text-gray-700 focus-visible:text-gray-700 focus-visible:outline-none"
                >
                  {reveal ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
            ) : (
            <FormControl>
              {type === 'select' ? (
                <Select
                  value={field.value ?? ''}
                  onValueChange={(v) => {
                    field.onChange(v);
                    // (select doesn't emit ChangeEvent, so we don't call onChange here)
                  }}
                  disabled={disabled}
                >
                  <SelectTrigger
                    id={id}
                    className={cn(
                      'w-full border border-gray-300 focus:ring-orange-500 focus:ring-2',
                      hasError && 'border-red-500',
                      inputClassName
                    )}
                  >
                    <SelectValue placeholder={placeholder || `Select ${label}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {options?.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : type === 'textarea' ? (
                <>
                  <Textarea
                    {...field}
                    id={id}
                    rows={rows ?? 8}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    value={(field.value ?? '') as string}
                    disabled={disabled}
                    onChange={(e) => {
                      // ✅ preserve line breaks (normalize Windows \r\n)
                      const v = e.target.value.replace(/\r\n/g, '\n');
                      field.onChange(v);  // ✅ ALWAYS update RHF
                      onChange?.(e);      // optional side-effect
                    }}
                    className={cn(
                      'min-h-[180px] resize-y border border-gray-300 focus:ring-2 focus:ring-orange-500',
                      hasError && 'border-red-500',
                      inputClassName
                    )}
                  />

                  {(helperText || showCount) && (
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{helperText}</span>
                      {showCount && (
                        <span>
                          {currentLen}
                          {maxLength ? `/${maxLength}` : ''}
                        </span>
                      )}
                    </div>
                  )}
                </>
              ) : type === 'file' ? (
                <Input
                  id={id}
                  type="file"
                  accept={accept || 'image/*'}
                  multiple={multiple}
                  disabled={disabled}
                  onChange={(e) => {
                    handleFileChange(e);
                    onChange?.(e);
                  }}
                  className={cn(
                    'cursor-pointer file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-emerald-700 file:text-white hover:file:bg-emerald-800',
                    hasError ? 'border-red-500' : 'border-gray-300',
                    inputClassName
                  )}
                />
              ) : type === 'checkbox' ? (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={id}
                    checked={!!field.value}
                    disabled={disabled}
                    onCheckedChange={(checked) => field.onChange(checked)}
                  />
                  <Label htmlFor={id} className={cn('text-sm text-gray-700', labelClassName)}>
                    {label}
                  </Label>
                </div>
              ) : type === 'radio' ? (
                <RadioGroup
                  value={field.value ?? ''}
                  onValueChange={(v) => field.onChange(v)}
                  className="flex gap-4"
                >
                  {options?.map((opt) => (
                    <div key={opt.value} className="flex items-center gap-2">
                      <RadioGroupItem id={`${id}-${opt.value}`} value={opt.value} />
                      <Label htmlFor={`${id}-${opt.value}`} className="text-sm text-gray-700">
                        {opt.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <Input
                  {...field}
                  id={id}
                  type={type}
                  placeholder={placeholder}
                  // ✅ keep controlled, but allow external value override (your old behavior)
                  value={value ?? field.value ?? ''}
                  disabled={disabled}
                  onChange={(e) => {
                    field.onChange(e); // ✅ ALWAYS update RHF
                    onChange?.(e);     // optional side-effect
                  }}
                  className={cn(
                    'border border-gray-300 focus:ring-2 focus:ring-orange-500',
                    hasError && 'border-red-500',
                    inputClassName
                  )}
                />
              )}
            </FormControl>
            )}

            {/* keep your error UI unchanged */}
            <FormMessage className="text-xs text-red-500 flex items-center gap-1">
              {hasError && (
                <>
                  <LucideAlertCircle className="w-4 h-4" />
                  {errorMsg}
                </>
              )}
            </FormMessage>
          </FormItem>
        );
      }}
    />
  );
}

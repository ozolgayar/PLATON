import { forwardRef } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

interface FieldProps {
  label: string
  hint?: string
  children: ReactNode
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <div className="field">
      <label className="field__label">{label}</label>
      {children}
      {hint ? <span className="field__hint">{hint}</span> : null}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className = '', ...rest }: InputProps) {
  return <input className={['input', className].filter(Boolean).join(' ')} {...rest} />
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  tall?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className = '', tall = false, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={['textarea', tall ? 'textarea--tall' : '', className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
})

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>

export function Select({ className = '', children, ...rest }: SelectProps) {
  return (
    <select className={['select', className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </select>
  )
}
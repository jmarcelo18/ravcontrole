interface LogoMarkProps {
  className?: string;
  label?: string;
}

export default function LogoMark({ className = 'h-5 w-7', label = '' }: LogoMarkProps) {
  return (
    <img
      src="/Logotipo_RESERVA_Alta_Vista.png"
      alt={label}
      aria-hidden={label ? undefined : true}
      className={`object-contain ${className}`}
    />
  );
}

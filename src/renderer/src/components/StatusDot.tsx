import { motion } from 'framer-motion'

interface StatusDotProps {
  status: 'online' | 'offline' | 'checking' | 'unknown'
  pulse?: boolean
  size?: 'sm' | 'md' | 'lg'
}

const colors = {
  online: 'bg-green-500',
  offline: 'bg-red-500',
  checking: 'bg-yellow-500',
  unknown: 'bg-gray-500'
}

const sizes = {
  sm: 'w-2 h-2',
  md: 'w-3 h-3',
  lg: 'w-4 h-4'
}

export default function StatusDot({ status, pulse = true, size = 'md' }: StatusDotProps) {
  return (
    <motion.span
      className={`inline-block rounded-full ${sizes[size]} ${colors[status]} ${
        status === 'offline' && pulse ? 'animate-pulse-dot' : ''
      }`}
      animate={{
        scale: status === 'checking' ? [1, 1.3, 1] : 1
      }}
      transition={{
        duration: 1.5,
        repeat: status === 'checking' ? Infinity : 0,
        ease: 'easeInOut'
      }}
    />
  )
}

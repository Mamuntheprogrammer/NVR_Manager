import { motion } from 'framer-motion'

interface SkeletonProps {
  className?: string
  count?: number
}

export default function Skeleton({ className = 'h-4 w-full', count = 1 }: SkeletonProps) {
  const items = Array.from({ length: count })

  return (
    <>
      {items.map((_, i) => (
        <motion.div
          key={i}
          className={`rounded bg-[#2a2d50] animate-pulse ${className}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
        />
      ))}
    </>
  )
}

import { type ComponentPropsWithoutRef } from 'react';
import { cn } from '../../lib/cn';
export function Container({ className, ...props }: ComponentPropsWithoutRef<'div'>) { return <div className={cn('mx-auto w-full min-w-0 px-3 sm:px-4 lg:px-5', className)} {...props} />; }

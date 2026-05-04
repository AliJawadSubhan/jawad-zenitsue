import React from 'react';
import { cn } from '@/src/utils/cn';

interface ContainerProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export const Container: React.FC<ContainerProps> = ({ children, className, id }) => {
  return (
    <div 
      id={id}
      className={cn(
        "relative mx-auto w-full max-w-[1100px] px-6 md:px-10",
        className
      )}
    >
      {children}
    </div>
  );
};

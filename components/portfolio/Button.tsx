import {forwardRef, cloneElement, isValidElement, type ComponentPropsWithoutRef} from 'react';
type Props=ComponentPropsWithoutRef<'button'>&{variant?:string;asChild?:boolean};
export const Button=forwardRef<HTMLButtonElement,Props>(function Button({variant,asChild,children,...props},ref) {
  if(asChild&&isValidElement(children))return cloneElement(children,props);
  return <button ref={ref} {...props}>{children}</button>
});

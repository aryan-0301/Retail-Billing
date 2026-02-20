import React, { forwardRef } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

export type KeyboardScreenProps = React.ComponentProps<
  typeof KeyboardAwareScrollView
>;

/**
 * Reusable keyboard-aware scroll wrapper. Use as the scroll root for screens
 * that contain TextInput so the focused input stays visible when the keyboard opens.
 * All props are passed through. enableOnAndroid defaults to true so keyboard scroll
 * works on Android (library default is false); override via props if needed.
 * Forward ref: pass innerRef to the library so parent can get the scroll ref and
 * call scrollToEnd() / scrollTo() when focusing a lower field (keyboard already open).
 */
const KeyboardScreenComponent = (
  {
    children,
    enableOnAndroid = true,
    innerRef: innerRefProp,
    ...rest
  }: KeyboardScreenProps,
  ref: React.Ref<any>
) => {
  // Library expects innerRef to be a callback (function). forwardRef gives a ref object.
  // Convert ref object to callback so the library can call it with the scroll view instance.
  const innerRefCallback =
    typeof innerRefProp === 'function'
      ? innerRefProp
      : ref != null && typeof ref === 'object' && 'current' in ref
        ? (r: any) => {
          (ref as React.MutableRefObject<any>).current = r;
        }
        : typeof ref === 'function'
          ? ref
          : undefined;

  return (
    <KeyboardAwareScrollView
      enableOnAndroid={enableOnAndroid}
      extraHeight={150}
      extraScrollHeight={50}
      enableAutomaticScroll={true}
      keyboardOpeningTime={Number.MAX_SAFE_INTEGER} // Disables animation for smoother feel on some devices, or adjust as needed
      keyboardShouldPersistTaps="handled"
      {...(innerRefCallback ? { innerRef: innerRefCallback } : {})}
      {...rest}
    >
      {children}
    </KeyboardAwareScrollView>
  );
};

export const KeyboardScreen = forwardRef(KeyboardScreenComponent);

export default KeyboardScreen;

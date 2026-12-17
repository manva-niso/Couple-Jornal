// src/types/react-pageflip.d.ts
declare module "react-pageflip" {
  import { Component, ReactNode } from "react";
  interface FlipBookProps {
    width: number;
    height: number;
    size?: "fixed" | "stretch";
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    className?: string;
    style?: React.CSSProperties;
    showCover?: boolean;
    children?: ReactNode;
    // react-pageflip ships no official types and accepts many more
    // passthrough props than are worth enumerating by hand here.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  }
  interface PageFlipController {
    getCurrentPageIndex(): number;
    flip(page: number): void;
    flipNext(): void;
    flipPrev(): void;
    turnToPage(page: number): void;
  }
  export default class HTMLFlipBook extends Component<FlipBookProps> {
    pageFlip(): PageFlipController;
  }
}
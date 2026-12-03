import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: "",
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unexpected application error.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          friendly = `${parsed.error} (${parsed.operationType ?? "op"} on ${parsed.path ?? "db"})`;
        }
      } catch {
        // Keep raw error text
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF6F7] px-4 py-12">
          <div className="w-full max-w-md rounded-2xl border border-[#5A1628]/20 bg-white p-6 text-center shadow-lg">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#7A1C32]">
              FAIQORA MED™
            </p>
            <h1 className="font-display mt-1 text-2xl font-bold text-[#1E191B]">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-xs text-[#1E191B]/70">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#5A1628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#7A1C32]"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

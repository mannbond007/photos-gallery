type LogMeta = Record<string, unknown>;

class Logger {
  private formatMessage(level: string, message: string, meta?: LogMeta) {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | Meta: ${JSON.stringify(meta)}` : "";
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
  }

  info(message: string, meta?: LogMeta) {
    console.info(this.formatMessage("info", message, meta));
  }

  warn(message: string, meta?: LogMeta) {
    console.warn(this.formatMessage("warn", message, meta));
  }

  error(message: string, error?: Error | unknown, meta?: LogMeta) {
    const errorMeta: LogMeta = { ...meta };
    if (error instanceof Error) {
      errorMeta.errName = error.name;
      errorMeta.errMsg = error.message;
      errorMeta.errStack = error.stack;
    } else if (error) {
      errorMeta.err = String(error);
    }
    console.error(this.formatMessage("error", message, errorMeta));
  }

  debug(message: string, meta?: LogMeta) {
    if (process.env.NODE_ENV !== "production") {
      console.debug(this.formatMessage("debug", message, meta));
    }
  }
}

export const logger = new Logger();

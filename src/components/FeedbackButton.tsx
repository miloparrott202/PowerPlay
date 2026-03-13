"use client";

import React from "react";

const MAILTO_LINK =
  "https://mail.google.com/mail/?view=cm&fs=1&to=milotparrott@gmail.com&su=%5BPowerPlay%20Comment%5D";

export default function FeedbackButton() {
  return (
    <a
      href={MAILTO_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-28 z-40 w-10 h-10 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs font-mono flex items-center justify-center hover:bg-gray-700 hover:text-white transition-colors"
      title="Send Feedback"
    >
      @
    </a>
  );
}

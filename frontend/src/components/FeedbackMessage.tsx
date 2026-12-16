export default function FeedbackMessage({
  message,
  type = 'success'
}: {
  message: string
  type?: 'success' | 'error'
}) {
  return (
    <div
      style={{
        marginTop: 16,
        padding: 14,
        borderRadius: 12,
        background: type === 'error' ? '#fee2e2' : '#ecfccb',
        color: type === 'error' ? '#991b1b' : '#365314'
      }}
    >
      {message}
    </div>
  )
}

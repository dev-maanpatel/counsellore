/** Example WhatsApp conversation, for illustration. */
export function SampleChat() {
  return (
    <div className="chat-stage rv rv-r" data-tilt="5">
      <div className="chat" aria-hidden="true">
        <div className="bar">
          <img src="/assets/icon.png" alt="" />
          <div>
            <b>Counsellore</b>
            <span>Usually replies on WhatsApp</span>
          </div>
        </div>
        <div className="body">
          <div className="msg out">
            Hi, I want to register a Pvt Ltd company in Surat. What will it cost?<small>10:42</small>
          </div>
          <div className="msg in">
            Hi! Happy to help. Our quote covers:
            <ul>
              <li>Name approval</li>
              <li>MOA &amp; AOA drafting</li>
              <li>Incorporation, DIN, PAN &amp; TAN</li>
            </ul>
            Share your capital and number of directors and we'll send an exact quote.<small>10:44</small>
          </div>
          <div className="msg out">
            2 directors, ₹1 lakh capital. Need GST too.<small>10:45</small>
          </div>
          <div className="msg in">
            Done. Here's your quote with the document checklist:
            <div className="q">
              <span>Incorporation + GST + Udyam</span>
              <b>PDF</b>
            </div>
            <small>10:52</small>
          </div>
        </div>
      </div>
    </div>
  );
}

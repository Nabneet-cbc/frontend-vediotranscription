import { useState, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import rightarrow from '@/assets/images/rightarrow.svg';
import statusicon from '@/assets/images/status-icon.svg';
import generateicon from '@/assets/images/generate-icon.svg';
import planicon from '@/assets/images/plan-icon.svg';
import checkicon from '@/assets/images/checkicon.svg';
import Processing from '@/assets/images/processing.png';
import Generate from '@/assets/images/generate.png';
import plan from '@/assets/images/plan.png';
import copyplan from '@/assets/images/copy.png';


const baseUrl = import.meta.env.VITE_API_BASE_URL

function Transcript() {
  const firstScrollRef = useRef(null);
  const secondScrollRef = useRef(null);
  
  const [currentActive, setCurrentActive] = useState("");
  const [transcript, setTranscript] = useState("");
  const [source, setSource] = useState({firstUrlSource: "first url", secondUrlSource: "second url"});
  const [plan, setPlan] = useState([]);
  const [link, setLink] = useState("");
  const [loadingGenerate, setLoadingGenerate] = useState(false);
  const [loadingGeneratePlan, setLoadingGeneratePlan] = useState(false);
  const [isGenerateError, setIsGenerateError] = useState(false);
  const [isPlanError, setIsPlanError] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [generatePlanError, setGeneratePlanError] = useState("");
  const [status, setStatus] = useState({ message: [], isCompleted: false });
  const [progress, setProgress] = useState(0);
  const [progressSecond, setProgressSecond ] = useState(0)
  const [copyMessage, setCopyMessage] = useState({textCopyMessageOne: false, textCopyMessageSecond: false})


  const [transcriptSecond, setTranscriptSecond] = useState("");
  const [planSecond, setPlanSecond] = useState([]);
  const [linkSecond, setLinkSecond] = useState("");
  const [loadingGenerateSecond, setLoadingGenerateSecond] = useState(false);
  const [loadingGeneratePlanSecond, setLoadingGeneratePlanSecond] = useState(false);
  const [isGenerateErrorSecond, setIsGenerateErrorSecond] = useState(false);
  const [isPlanErrorSecond, setIsPlanErrorSecond] = useState(false);
  const [generateErrorSecond, setGenerateErrorSecond] = useState("");
  const [generatePlanErrorSecond, setGeneratePlanErrorSecond] = useState("");
  const [statusSecond, setStatusSecond] = useState({ message: [], isCompleted: false });

  useEffect(() => {
    if (firstScrollRef.current) {
      firstScrollRef.current.scrollTop = firstScrollRef.current.scrollHeight;
    }
  }, [transcript]);

  useEffect(() => {
    if (secondScrollRef.current) {
      secondScrollRef.current.scrollTop = secondScrollRef.current.scrollHeight;
    }
  }, [transcriptSecond]);

  console.log("pro", progress)
  const handleGenerate = () => {
    setCurrentActive('first')
    setTranscript("");
    setProgress(0)
    setPlan([]);
    setIsGenerateError(false);
    setIsPlanError(false);
    setGenerateError("");
    setGeneratePlanError("");
    setStatus({ message: [], isCompleted: false });
    setLoadingGenerate(true);

    console.log("Senior debug - Calling GET:", `${baseUrl}/transcribe?url=${encodeURIComponent(link)}`);

    // Use async/await with proper stream reading for real-time updates
    (async () => {
      let isTranscriptStarted = false;
      let isTranscriptEnded = false;
      let buffer = "";

      try {
        const res = await fetch(`${baseUrl}/transcribe`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Accept": "text/plain, */*" 
          },
          body: JSON.stringify({ url: link })
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");

        while (true) {
          const { done, value } = await reader.read();

          // Process any remaining bytes in buffer when stream ends
          if (done) {
            if (buffer.trim()) {
              processLine(buffer.trim());
            }
            break;
          }

          // Decode the incoming bytes (stream:true keeps partial chars in internal state)
          buffer += decoder.decode(value, { stream: true });

          // Split on newlines — server sends one message per line
          const lines = buffer.split("\n");
          // Keep the last incomplete line in the buffer
          buffer = lines.pop() ?? "";

          for (const raw of lines) {
            const line = raw.trim();
            if (!line) continue;
            processLine(line);
          }
        }

        // Mark loading done after full stream
        setLoadingGenerate(false);

      } catch (err) {
        console.error("Transcription stream error:", err);
        setIsGenerateError(true);
        let msg = "Something went wrong";
        try {
          const parsed = JSON.parse(err.message.replace(/^Error:\s*/, ""));
          msg = parsed?.detail?.[0]?.msg || parsed?.detail || msg;
        } catch {
          msg = err.message || msg;
        }
        setGenerateError(msg);
        setStatus({ message: [], isCompleted: true });
        setLoadingGenerate(false);
      }

      // processLine uses flushSync so React renders EACH line immediately
      // (React 18 automatic batching would otherwise group all updates → shows all at once)
      function processLine(line) {
        if (!isTranscriptStarted) {
          if (line.includes("TRANSCRIPT_START")) {
            isTranscriptStarted = true;
            flushSync(() => setProgress(100));
          } else {
            // Parse progress: "Some status message,42%"
            const commaIdx = line.lastIndexOf(",");
            if (commaIdx !== -1) {
              const percentStr = line.slice(commaIdx + 1).replace("%", "").trim();
              const percent = parseInt(percentStr, 10);
              if (!isNaN(percent)) {
                flushSync(() => setProgress(percent));
              }
            }
            flushSync(() =>
              setStatus(prev => ({
                ...prev,
                message: [...prev.message, line],
              }))
            );
          }
        } else if (!isTranscriptEnded) {
          if (line.includes("TRANSCRIPT_END") || line.includes("Transcription completed")) {
            isTranscriptEnded = true;
            flushSync(() => setStatus(prev => ({ ...prev, isCompleted: true })));
          } else {
            // Force immediate render for each line — ChatGPT-style streaming
            flushSync(() => setTranscript(prev => prev + line + "\n"));
          }
        }
      }
    })();
  };

  const handleGenerateSecond = () => {
    setCurrentActive("second")
    setProgressSecond(0);
    setTranscriptSecond("");
    setPlanSecond([]);
    setIsGenerateErrorSecond(false);
    setIsPlanErrorSecond(false);
    setGenerateErrorSecond("");
    setGeneratePlanErrorSecond("");
    setStatusSecond({ message: [], isCompleted: false });
    setLoadingGenerateSecond(true);

    console.log("Senior debug - Calling GET (Second):", `${baseUrl}/transcribe?url=${encodeURIComponent(linkSecond)}`);

    (async () => {
      let isTranscriptStarted = false;
      let isTranscriptEnded = false;
      let buffer = "";

      try {
        const res = await fetch(`${baseUrl}/transcribe`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Accept": "text/plain, */*" 
          },
          body: JSON.stringify({ url: linkSecond })
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");

        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            if (buffer.trim()) processLine(buffer.trim());
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const raw of lines) {
            const line = raw.trim();
            if (!line) continue;
            processLine(line);
          }
        }

        setLoadingGenerateSecond(false);

      } catch (err) {
        console.error("Transcription stream error (second):", err);
        setIsGenerateErrorSecond(true);
        let msg = "Something went wrong";
        try {
          const parsed = JSON.parse(err.message.replace(/^Error:\s*/, ""));
          msg = parsed?.detail?.[0]?.msg || parsed?.detail || msg;
        } catch {
          msg = err.message || msg;
        }
        setGenerateErrorSecond(msg);
        setStatusSecond({ message: [], isCompleted: true });
        setLoadingGenerateSecond(false);
      }

      // flushSync forces React to render each line immediately (bypasses React 18 batching)
      function processLine(line) {
        if (!isTranscriptStarted) {
          if (line.includes("TRANSCRIPT_START")) {
            isTranscriptStarted = true;
            flushSync(() => setProgressSecond(100));
          } else {
            const commaIdx = line.lastIndexOf(",");
            if (commaIdx !== -1) {
              const percentStr = line.slice(commaIdx + 1).replace("%", "").trim();
              const percent = parseInt(percentStr, 10);
              if (!isNaN(percent)) flushSync(() => setProgressSecond(percent));
            }
            flushSync(() =>
              setStatusSecond(prev => ({
                ...prev,
                message: [...prev.message, line],
              }))
            );
          }
        } else if (!isTranscriptEnded) {
          if (line.includes("TRANSCRIPT_END") || line.includes("Transcription completed")) {
            isTranscriptEnded = true;
            flushSync(() => setStatusSecond(prev => ({ ...prev, isCompleted: true })));
          } else {
            flushSync(() => setTranscriptSecond(prev => prev + line + "\n"));
          }
        }
      }
    })();
  };


  const handlePlanSecond = () => {
    setLoadingGeneratePlanSecond(true);
    setGeneratePlanErrorSecond("");

    fetch(`${baseUrl}/action_points`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ transcript: transcriptSecond }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw data;
        }
        return data;
      })
      .then((data) => {
        setPlanSecond(data?.gen_task || []);
        setLoadingGeneratePlanSecond(false);
      })
      .catch((err) => {
        console.error("Plan generation error:", err);
        setIsPlanErrorSecond(true);
        const msg = err?.detail?.[0]?.msg || "Failed to generate plan.";
        setGeneratePlanErrorSecond(msg);
        setLoadingGeneratePlanSecond(false);
      });
  };
  const handlePlan = () => {
    setLoadingGeneratePlan(true);
    setGeneratePlanError("");

    fetch(`${baseUrl}/action_points`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ transcript }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw data;
        }
        return data;
      })
      .then((data) => {
        setPlan(data?.gen_task || []);
        setLoadingGeneratePlan(false);
      })
      .catch((err) => {
        console.error("Plan generation error:", err);
        setIsPlanError(true);
        const msg = err?.detail?.[0]?.msg || "Failed to generate plan.";
        setGeneratePlanError(msg);
        setLoadingGeneratePlan(false);
      });
  };

  const handleCopyAll = async (arr, key) => {

    const textToCopy = arr.join('\n')
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopyMessage(pre => ({...pre, [key]: true}));
      setTimeout(() => setCopyMessage(pre => ({...pre, [key]: false})), 800)
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  };

  return (
    <>
    
      <div className={`urlbox ${loadingGenerate || loadingGenerateSecond || status.message?.length > 0 || statusSecond.message?.length > 0 ? 'full-width-url' : ''}`}>
        {/* <h1>Convert Video To Text</h1> */}
        {/* <p>Enter a video link to generate a text-based plan of action</p> */} 
        {/* <label htmlFor="link">Video Link</label> */}
        <div className="search">
          <div className="serch-box">
            <div className="serch-wrap">
              <input
                type="url"
                placeholder="Enter your first url here..."
                value={link}
                onChange={(e) => {setLink(e.target.value);
                setSource(prev => ({...prev, firstUrlSource: e.target.value.split(".")[1] === "youtube" ? "youtube" : e.target.value.split(".")[1] === "loom" ? "loom" :
                   e.target.value.split(".")[1] === "awesomescreenshot" ? "awesome screenshot" : "first url"})); 
                }}
                required
              />
              <button onClick={handleGenerate} disabled={loadingGenerate || !link}>
                {loadingGenerate ? "Generating..." : "Generate"}
              <img src={rightarrow} />
            </button>
            </div>
            <p>Link a Zoom, YouTube, Loom, or screen recording. We turn it into accurate, structured text.
            </p>
                          {isGenerateError && <p className="error-msg "style={{ color: "red" }}>{generateError}</p>}                       
              {isPlanError && (
                <p style={{ color: "red" }}>{generatePlanError}</p>
              )}
            
          </div>

          <div className="serch-box">
          <div className="serch-wrap">
          <input
            type="url"
            placeholder="Enter your second url here..."
            value={linkSecond}
            onChange={(e) => {setLinkSecond(e.target.value);
              setSource(prev => ({...prev, secondUrlSource: e.target.value.split(".")[1] === "youtube" ? "youtube" : e.target.value.split(".")[1] === "loom" ? "loom" :
                   e.target.value.split(".")[1] === "awesomescreenshot" ? "awesome screenshot" : "second url"})); 
            }}
            required
          />
          <button onClick={handleGenerateSecond} disabled={loadingGenerateSecond || !linkSecond}>
            {loadingGenerateSecond ? "Generating..." : "Generate"}
          <img src={rightarrow} />
        </button>
        </div>
            <p>Link a Zoom, YouTube, Loom, or screen recording. We turn it into accurate, structured text.
            </p>
          {isGenerateErrorSecond && <p className="error-msg "style={{ color: "red" }}>{generateErrorSecond}</p>}
            {isPlanErrorSecond && (
                <p style={{ color: "red" }}>{generatePlanErrorSecond}</p>
              )}  
          </div>
        </div>
       
      </div>


      {(loadingGenerate || loadingGenerateSecond || (Array.isArray(status.message) && status.message?.length > 0) || (Array.isArray(statusSecond.message) && statusSecond.message?.length > 0)) && 
      <>
      <nav className="url-tabs">
          <div className="nav nav-tabs" id="nav-tab" role="tablist">
            <button onClick={() => setCurrentActive("first")} disabled={!loadingGenerate && (!status.message || status.message?.length === 0)} className={`nav-link ${currentActive === "first" ? "active" : "" }`} >{source?.firstUrlSource} </button>
            <button onClick={() => setCurrentActive("second")} disabled={!loadingGenerateSecond && (!statusSecond.message || statusSecond.message?.length === 0)} className={`nav-link ${currentActive === "second" ? "active" : "" }`}  >{source.secondUrlSource}</button>
          </div>
      </nav>


      <div className="tab-content" id="nav-tabContent">
        <div className={`tab-pane fade ${currentActive === "first" ? "show active" : "" }`} id="nav-home" role="tabpanel" aria-labelledby="nav-home-tab">
          <div className="genererated-content">
            <div className="row">
              {/* <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16">
                {Array.isArray(status.message) && status.message?.length > 0 && 
                  <div className="status g-div">
                <h3><img src={statusicon} />Status:</h3> 
                  <div className="scrollbar" id="style-4">
                <ul>
                  {status.message.map(m => m?.trim() ? <li>{m} <img src={checkicon} /> </li>: null)}
                </ul>
                </div>
              </div>
                }
              </div> */}
              <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16 pro-1">
                <div className="progress g-div">            
                    <h3><img src={Processing} />Processing:</h3>
                    <div className="progress-container">
                      {status.message.length > 0 && (
                        <div style={{ marginBottom: '12px', fontSize: '14px', color: '#4b5563', textAlign: 'left', fontWeight: '500' }}>
                          <span style={{ color: '#64ae21', marginRight: '6px' }}>●</span>
                          {status.message[status.message.length - 1].split(',')[0]}
                        </div>
                      )}
                      <div className="progress-bar-wtap">
                        <div className="progress-bar" style={{ width: `${progress}%` }}>
                          {progress}%
                        </div>
                      </div>
                    </div>     
                </div>            
              </div>
              <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16">
                {transcript?.length > 0 && (
                <div className="generate-text g-div" >
                  <h3><img src={generateicon} />Generated Transcript (Streaming):</h3>
                 <div className="scrollbar" id="style-4" ref={firstScrollRef}>
                  <p className="transcript">
                    {transcript}
                    {!status.isCompleted && <span className="typing-cursor"></span>}
                  </p>
                  </div>
                  {transcript && (
                    <button onClick={handlePlan} disabled={loadingGeneratePlan || plan?.length > 0 || !status.isCompleted}>
                      {loadingGeneratePlan ? "Generating Plan..." : "Generate Plan"}
                    </button>
                  )}
                </div>
              )}
              </div>
              <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16">
                {plan.length > 0 && (
                <div className="plan-section g-div">
                  <h3><img src={planicon} />Plan of Action</h3>
                    <div className="scrollbar" id="style-4">
                  <ul className="plan-container">
                    {plan.map((value, index) => (
                      <li key={index}><img src={checkicon} />{value}</li>
                    ))}
                  </ul>
                  </div>
                    <button onClick={() => { handleCopyAll(plan, "textCopyMessageOne")}}> <img src={copyplan} />{copyMessage.textCopyMessageOne ? "Copied" :"Copy Plan of Action"}</button>
                </div>
              )}
              </div>
            </div>

          </div>
        </div>


        
        <div className={`tab-pane fade ${currentActive === "second" ? "show active" : "" }`} id="nav-profile" role="tabpanel" aria-labelledby="nav-profile-tab">
              <div className="genererated-content">
            <div className="row">
              {/* <div className="col-lg-6 col-md-12 col-sm-12 col-12 p-16">
                {Array.isArray(statusSecond.message) && statusSecond.message?.length > 0 && 
                  <div className="status g-div">
                <h3><img src={statusicon} />Status:</h3> 
                <div className="scrollbar" id="style-4">
                <ul>
                  {statusSecond.message.map(m => m?.trim() ? <li>{m} <img src={checkicon} /> </li>: null)}
                </ul>
                </div>
              </div>
                }
              </div> */}
               <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16 pro-2">
                <div className="progress g-div">            
                    <h3><img src={Processing} />Processing:</h3>
                    <div className="progress-container">
                      {statusSecond.message.length > 0 && (
                        <div style={{ marginBottom: '12px', fontSize: '14px', color: '#4b5563', textAlign: 'left', fontWeight: '500' }}>
                          <span style={{ color: '#64ae21', marginRight: '6px' }}>●</span>
                          {statusSecond.message[statusSecond.message.length - 1].split(',')[0]}
                        </div>
                      )}
                      <div className="progress-bar-wtap">
                        <div className="progress-bar" style={{ width: `${progressSecond}%` }}>
                          {progressSecond}%
                        </div>
                      </div>
                    </div>     
                </div>            
              </div>
              <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16">
                {transcriptSecond?.length > 0 && (
                <div className="generate-text g-div" >
                  <h3><img src={generateicon} />Generated Transcript (Streaming):</h3>
                 <div className="scrollbar" id="style-4" ref={secondScrollRef}>
                  <p className="transcript">
                    {transcriptSecond}
                    {!statusSecond.isCompleted && <span className="typing-cursor"></span>}
                  </p>
                  </div>
                  {transcriptSecond && (
                    <button onClick={handlePlanSecond} disabled={loadingGeneratePlanSecond || planSecond?.length > 0 || !statusSecond.isCompleted}>
                      {loadingGeneratePlanSecond ? "Generating Plan..." : "Generate Plan"}
                    </button>
                  )}
                </div>
              )}
              </div>
              <div className="col-lg-12 col-md-12 col-sm-12 col-12 p-16">
                {planSecond.length > 0 && (
                <div className="plan-section g-div">
                  <h3><img src={planicon} />Plan of Action</h3>
                    <div className="scrollbar" id="style-4">
                  <ul className="plan-container">
                    {planSecond.map((value, index) => (
                      <li key={index}><img src={checkicon} />{value}</li>
                    ))}
                  </ul>
                  </div> <button onClick={() => { handleCopyAll(planSecond, "textCopyMessageSecond")}}><img src={copyplan} />{copyMessage.textCopyMessageSecond ? "Copied" :"Copy Plan of Action"}</button>                  
                </div>
              )}
              </div>
          </div>
          
              </div>
        </div> 
      </div>
      </>
      }
    
     

    </>
      
  );
}

export  { Transcript };

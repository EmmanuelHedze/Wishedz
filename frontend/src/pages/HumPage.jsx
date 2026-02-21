import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { 
  Mic, MicOff, ArrowLeft, Sparkles, Music, AlertCircle, Loader2, Code, Square,
  CheckCircle, RefreshCw, ChevronRight, AlertTriangle
} from 'lucide-react';

const HumPage = () => {
  const navigate = useNavigate();
  const { user, refreshUser, devMode, useMockData } = useAuth();
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('record');
  
  // Selection list state
  const [showSelectionList, setShowSelectionList] = useState(false);
  const [alternatives, setAlternatives] = useState([]);
  const [selectedSong, setSelectedSong] = useState(null);
  
  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [transcribing, setTranscribing] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      toast.success('Recording started! Hum your melody...');
    } catch (error) {
      console.error('Microphone error:', error);
      toast.error('Could not access microphone. Please allow microphone access.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      toast.success('Recording stopped!');
    }
  };

  const transcribeAndIdentify = async () => {
    if (!audioBlob) {
      toast.error('Please record your humming first');
      return;
    }

    setTranscribing(true);
    try {
      const formData = new FormData();
      formData.append('file', audioBlob, 'recording.webm');

      const transcribeResponse = await axios.post(
        `${API}/audio/transcribe`,
        formData,
        { 
          withCredentials: true,
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      let humDescription = transcribeResponse.data.transcription || '';
      
      if (!humDescription || humDescription.trim() === '') {
        humDescription = 'A hummed melody with unclear words';
      }

      await identifySongWithAlternatives(humDescription);

    } catch (error) {
      console.error('Transcription error:', error);
      toast.error('Failed to process audio. Try describing the melody instead.');
    } finally {
      setTranscribing(false);
    }
  };

  const identifySongWithAlternatives = async (melodyDescription) => {
    if (!melodyDescription?.trim()) {
      toast.error('Please describe the melody first');
      return;
    }

    setLoading(true);
    setShowSelectionList(false);
    setAlternatives([]);
    
    try {
      const response = await axios.post(
        `${API}/songs/identify-with-alternatives`,
        { description: melodyDescription.trim() },
        { withCredentials: true }
      );
      
      const data = response.data;
      
      if (data.needs_confirmation) {
        // Confidence < 80%, show selection list
        setShowSelectionList(true);
        setAlternatives([data.primary_match, ...data.alternatives]);
        setSelectedSong(data.primary_match);
        toast.info('Multiple matches found. Please select the correct song.');
      } else {
        // High confidence match
        setResult(data.primary_match);
        setSelectedSong(data.primary_match);
        if (user) await refreshUser();
        toast.success('Song identified with high confidence!');
      }
    } catch (error) {
      console.error('Identify error:', error);
      toast.error(error.response?.data?.detail || 'Failed to identify song');
    } finally {
      setLoading(false);
    }
  };

  const confirmSelection = async (song) => {
    setSelectedSong(song);
    setResult(song);
    setShowSelectionList(false);
    
    try {
      await axios.post(
        `${API}/songs/confirm-selection?song_id=${song.song_id}`,
        {},
        { withCredentials: true }
      );
      toast.success(`Confirmed: ${song.title} by ${song.artist}`);
    } catch (error) {
      console.error('Confirm error:', error);
    }
  };

  const handleTryAgain = () => {
    setShowSelectionList(false);
    setAlternatives([]);
    setResult(null);
    setSelectedSong(null);
    setDescription('');
    setAudioBlob(null);
    setRecordingTime(0);
    setActiveTab('describe');  // Reset to describe tab
  };

  const handleIdentify = () => identifySongWithAlternatives(description);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getConfidenceColor = (confidence) => {
    if (confidence >= 80) return 'text-success';
    if (confidence >= 50) return 'text-amber-400';
    return 'text-destructive';
  };

  const exampleDescriptions = [
    "A catchy pop song that goes da da da da da with a happy beat",
    "A slow ballad with piano, the chorus sounds like 'I will always'",
    "An upbeat dance song from the 80s with synthesizers",
    "A rock song with heavy guitar riffs, sounds like 'smoke on the water'"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="back-btn"
            variant="ghost"
            onClick={() => navigate(user ? '/dashboard' : '/')}
            className="gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </Button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Music className="w-4 h-4 text-white" />
            </div>
            <span className="font-heading font-semibold">HumLyrics</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            {devMode && !user && (
              <span className="flex items-center gap-1 text-success">
                <Code className="w-4 h-4" />
                {useMockData ? 'Mock Data' : 'Dev Mode'}
              </span>
            )}
            {user && (
              <>
                <span className="text-muted-foreground">Credits:</span>
                <span className="font-semibold text-secondary">{user?.credits || 0}</span>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-heading font-bold text-3xl sm:text-4xl mb-4">
            Identify Your Song
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Record yourself humming or describe the melody. Our AI will identify it!
          </p>
        </motion.div>

        {/* Selection List - Show when confidence < 80% */}
        <AnimatePresence>
          {showSelectionList && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="glass p-8 mb-8">
                <div className="flex items-center gap-3 mb-6">
                  <AlertTriangle className="w-6 h-6 text-amber-400" />
                  <div>
                    <h2 className="font-heading font-semibold text-xl">Multiple Matches Found</h2>
                    <p className="text-sm text-muted-foreground">
                      We found several possible matches. Please select the correct song:
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {alternatives.map((song, index) => (
                    <motion.div
                      key={song.song_id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={() => confirmSelection(song)}
                      className={`p-4 rounded-xl cursor-pointer transition-all ${
                        selectedSong?.song_id === song.song_id 
                          ? 'bg-primary/20 border-2 border-primary' 
                          : 'bg-surface hover:bg-surface-highlight border-2 border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary/50 to-accent/50 flex items-center justify-center">
                            <Music className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{song.title}</h3>
                            <p className="text-sm text-muted-foreground">{song.artist}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className={`font-mono font-bold ${getConfidenceColor(song.confidence)}`}>
                              {Math.round(song.confidence)}%
                            </span>
                            <p className="text-xs text-muted-foreground">confidence</p>
                          </div>
                          {selectedSong?.song_id === song.song_id && (
                            <CheckCircle className="w-6 h-6 text-primary" />
                          )}
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-muted-foreground line-clamp-2">
                        {song.lyrics}
                      </p>
                    </motion.div>
                  ))}
                </div>

                <div className="flex gap-4 mt-6">
                  <Button
                    data-testid="confirm-selection-btn"
                    onClick={() => selectedSong && confirmSelection(selectedSong)}
                    disabled={!selectedSong}
                    className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
                  >
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Confirm Selection
                  </Button>
                  <Button
                    data-testid="try-again-btn"
                    variant="outline"
                    onClick={handleTryAgain}
                    className="border-white/20 hover:bg-white/5 rounded-full"
                  >
                    <RefreshCw className="w-5 h-5 mr-2" />
                    None of These / Try Again
                  </Button>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {!result && !showSelectionList ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="glass p-8">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-8 bg-surface">
                  <TabsTrigger value="record" className="data-[state=active]:bg-primary/20">
                    <Mic className="w-4 h-4 mr-2" />
                    Record Humming
                  </TabsTrigger>
                  <TabsTrigger value="describe" className="data-[state=active]:bg-primary/20">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Describe Melody
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="record" className="mt-0">
                  <div className="text-center">
                    {/* Recording Button */}
                    <div className="relative inline-block mb-8">
                      {isRecording && (
                        <>
                          <div className="absolute inset-0 animate-ping rounded-full bg-accent/30" style={{ animationDuration: '1.5s' }} />
                          <div className="absolute inset-0 animate-pulse rounded-full bg-accent/20" />
                        </>
                      )}
                      <button
                        data-testid="record-btn"
                        onClick={isRecording ? stopRecording : startRecording}
                        disabled={transcribing || loading}
                        className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
                          isRecording 
                            ? 'bg-gradient-to-br from-accent to-primary shadow-glow-pink scale-110' 
                            : 'bg-gradient-to-br from-primary to-accent shadow-glow-lg hover:scale-105'
                        }`}
                      >
                        {isRecording ? (
                          <Square className="w-12 h-12 text-white" />
                        ) : (
                          <Mic className="w-12 h-12 text-white" />
                        )}
                      </button>
                    </div>

                    {/* Recording Status */}
                    <div className="mb-6">
                      {isRecording ? (
                        <div className="text-accent font-mono text-2xl">
                          Recording... {formatTime(recordingTime)}
                        </div>
                      ) : audioBlob ? (
                        <div className="text-success">
                          Recording captured! ({formatTime(recordingTime)})
                        </div>
                      ) : (
                        <div className="text-muted-foreground">
                          Tap the microphone to start recording
                        </div>
                      )}
                    </div>

                    {/* Transcribe & Identify Button */}
                    {audioBlob && !isRecording && (
                      <Button
                        data-testid="identify-recording-btn"
                        onClick={transcribeAndIdentify}
                        disabled={transcribing || loading}
                        className="bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full py-6 px-8 text-lg font-semibold"
                      >
                        {transcribing ? (
                          <>
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            Analyzing...
                          </>
                        ) : loading ? (
                          <>
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            Identifying...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-5 h-5 mr-2" />
                            Identify Song
                          </>
                        )}
                      </Button>
                    )}

                    {/* Re-record button */}
                    {audioBlob && !isRecording && (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setAudioBlob(null);
                          setRecordingTime(0);
                        }}
                        className="mt-4 text-muted-foreground"
                      >
                        <MicOff className="w-4 h-4 mr-2" />
                        Record Again
                      </Button>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="describe" className="mt-0">
                  <Textarea
                    data-testid="melody-description-input"
                    placeholder="Describe the melody... e.g., 'A slow song that goes la la la with piano in the background'"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[150px] bg-surface border-white/10 text-white placeholder:text-muted-foreground focus:border-primary resize-none mb-6"
                  />

                  {/* Example Suggestions */}
                  <div className="mb-6">
                    <p className="text-sm text-muted-foreground mb-3">Try these examples:</p>
                    <div className="flex flex-wrap gap-2">
                      {exampleDescriptions.map((example, index) => (
                        <button
                          key={index}
                          onClick={() => setDescription(example)}
                          className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5 transition-colors"
                        >
                          {example.substring(0, 40)}...
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    data-testid="identify-song-btn"
                    onClick={handleIdentify}
                    disabled={loading || !description.trim()}
                    className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full py-6 text-lg font-semibold"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Identifying...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5 mr-2" />
                        Identify Song
                      </>
                    )}
                  </Button>
                </TabsContent>
              </Tabs>

              {!devMode && user && (user?.credits || 0) <= 2 && (
                <div className="mt-4 flex items-center gap-2 text-sm text-amber-400">
                  <AlertCircle className="w-4 h-4" />
                  <span>Low credits! <button onClick={() => navigate('/pricing')} className="underline">Get more</button></span>
                </div>
              )}
            </Card>
          </motion.div>
        ) : result && !showSelectionList ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="glass p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Music className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h2 className="font-heading font-bold text-2xl">{result.title}</h2>
                    {result.confidence && (
                      <span className={`text-sm font-mono ${getConfidenceColor(result.confidence)}`}>
                        {Math.round(result.confidence)}% match
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground">{result.artist}</p>
                  {result.album && (
                    <p className="text-sm text-muted-foreground">Album: {result.album}</p>
                  )}
                </div>
                <CheckCircle className="w-8 h-8 text-success" />
              </div>

              <div className="bg-surface rounded-xl p-6 mb-6">
                <h3 className="font-semibold mb-4">Song Description</h3>
                <p className="text-muted-foreground whitespace-pre-line">
                  {result.lyrics}
                </p>
              </div>

              <div className="flex gap-4">
                <Button
                  data-testid="view-full-lyrics-btn"
                  onClick={() => navigate(`/song/${result.song_id}`, { state: { song: result } })}
                  className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
                >
                  <ChevronRight className="w-5 h-5 mr-2" />
                  View Details & AI Sing Along
                </Button>
                <Button
                  data-testid="try-another-btn"
                  variant="outline"
                  onClick={handleTryAgain}
                  className="border-white/20 hover:bg-white/5 rounded-full"
                >
                  Try Another
                </Button>
              </div>
            </Card>
          </motion.div>
        ) : null}
      </main>
    </div>
  );
};

export default HumPage;

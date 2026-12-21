import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Layout from './components/Layout';
import Home from './pages/Home';
import GoogleAuthProviderWrapper from './components/GoogleAuthProviderWrapper';
import SeoHeadManager from './components/SeoHeadManager';
import AuthGate from './components/AuthGate';

// Lazy load heavy components
const PdfEditor = React.lazy(() => import('./pages/PdfEditor'));
const PdfMergeSplit = React.lazy(() => import('./pages/PdfMergeSplit'));
const PdfToImage = React.lazy(() => import('./pages/PdfToImage'));
const PdfCompressor = React.lazy(() => import('./pages/PdfCompressor'));
const ImageCompressor = React.lazy(() => import('./pages/ImageCompressor'));
const ImageConverter = React.lazy(() => import('./pages/ImageConverter'));
const ImageCrop = React.lazy(() => import('./pages/ImageCrop'));
const ImageResize = React.lazy(() => import('./pages/ImageResize'));
const ImageEnhance = React.lazy(() => import('./pages/ImageEnhance'));
const DeletePdfPages = React.lazy(() => import('./pages/DeletePdfPages'));
const QrLink = React.lazy(() => import('./pages/QrLink'));
const PdfCompare = React.lazy(() => import('./pages/PdfCompare'));
const PdfSecurity = React.lazy(() => import('./pages/PdfSecurity'));
const JpgToPdf = React.lazy(() => import('./pages/JpgToPdf'));
const WatermarkStudio = React.lazy(() => import('./pages/WatermarkStudio'));
const PdfWatermark = React.lazy(() => import('./pages/PdfWatermark'));
const ChromaKeyEraser = React.lazy(() => import('./pages/ChromaKeyEraser'));
const Login = React.lazy(() => import('./pages/Login'));
const Register = React.lazy(() => import('./pages/Register'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Profile = React.lazy(() => import('./pages/Profile'));
const Admin = React.lazy(() => import('./pages/Admin'));
const FrameCreator = React.lazy(() => import('./pages/FrameCreator'));
const FrameViewer = React.lazy(() => import('./pages/FrameViewer'));
const RemoveAccents = React.lazy(() => import('./pages/RemoveAccents'));
const DriveCopy = React.lazy(() => import('./pages/DriveCopy'));
const AudioEditor = React.lazy(() => import('./pages/AudioEditor'));
const TextToSpeech = React.lazy(() => import('./pages/TextToSpeech'));
const AiImageGenerator = React.lazy(() => import('./pages/AiImageGenerator'));
const InteractiveEmbed = React.lazy(() => import('./pages/InteractiveEmbed'));
const EmbedPlayer = React.lazy(() => import('./pages/EmbedPlayer'));
const FlashcardDeck = React.lazy(() => import('./pages/FlashcardDeck'));
const ClassroomWheel = React.lazy(() => import('./pages/ClassroomWheel'));
const HotspotStudio = React.lazy(() => import('./pages/HotspotStudio'));
const InteractiveWorksheet = React.lazy(() => import('./pages/InteractiveWorksheet'));
const BranchingScenario = React.lazy(() => import('./pages/BranchingScenario'));
const BeforeAfterCompare = React.lazy(() => import('./pages/BeforeAfterCompare'));
const ProcessOrdering = React.lazy(() => import('./pages/ProcessOrdering'));
const SortingGame = React.lazy(() => import('./pages/SortingGame'));
const FormulaCalculator = React.lazy(() => import('./pages/FormulaCalculator'));
const ClassroomActivityTimer = React.lazy(() => import('./pages/ClassroomActivityTimer'));
const AnonymousQaWall = React.lazy(() => import('./pages/AnonymousQaWall'));
const QuizManager = React.lazy(() => import('./pages/QuizManager'));
const QuizExam = React.lazy(() => import('./pages/QuizExam'));
const SyllabusExamGenerator = React.lazy(() => import('./pages/SyllabusExamGenerator'));
const AiLessonSlideStudio = React.lazy(() => import('./pages/AiLessonSlideStudio'));
const IdPhotoStudio = React.lazy(() => import('./pages/IdPhotoStudio'));
const AttendanceManager = React.lazy(() => import('./pages/AttendanceManager'));
const AttendanceCheckIn = React.lazy(() => import('./pages/AttendanceCheckIn'));
const PracticeSubmissionManager = React.lazy(() => import('./pages/PracticeSubmissionManager'));
const PracticeSubmit = React.lazy(() => import('./pages/PracticeSubmit'));
const LeaderboardManager = React.lazy(() => import('./pages/LeaderboardManager'));
const LiveBattleHost = React.lazy(() => import('./pages/LiveBattleHost'));
const LiveBattlePlayer = React.lazy(() => import('./pages/LiveBattlePlayer'));
const AiVideoScriptStudio = React.lazy(() => import('./pages/AiVideoScriptStudio'));
const ChatWithPdf = React.lazy(() => import('./pages/ChatWithPdf'));
const AiPodcastStudio = React.lazy(() => import('./pages/AiPodcastStudio'));
const PdfSign = React.lazy(() => import('./pages/PdfSign'));
const PhotoCollage = React.lazy(() => import('./pages/PhotoCollage'));
const PhotoFilterStudio = React.lazy(() => import('./pages/PhotoFilterStudio'));
const MediaDownloader = React.lazy(() => import('./pages/MediaDownloader'));
const ScreenRecorder = React.lazy(() => import('./pages/ScreenRecorder'));
const CustomQrGenerator = React.lazy(() => import('./pages/CustomQrGenerator'));
const VideoCutter = React.lazy(() => import('./pages/VideoCutter'));
const TeachingGamesStudio = React.lazy(() => import('./pages/TeachingGamesStudio'));
const PdfPageNumber = React.lazy(() => import('./pages/PdfPageNumber'));
const PhotoEnhanceStudio = React.lazy(() => import('./pages/PhotoEnhanceStudio'));
const DuplicateFileFinder = React.lazy(() => import('./pages/DuplicateFileFinder'));
const SystemOptimizer = React.lazy(() => import('./pages/SystemOptimizer'));
const VideoComplianceChecker = React.lazy(() => import('./pages/VideoComplianceChecker'));
const DocComplianceChecker = React.lazy(() => import('./pages/DocComplianceChecker'));
const VideoMerger = React.lazy(() => import('./pages/VideoMerger'));
const AutoSubtitleStudio = React.lazy(() => import('./pages/AutoSubtitleStudio'));
const VideoToAudioExtractor = React.lazy(() => import('./pages/VideoToAudioExtractor'));
const PartyMemberProfileUpdate = React.lazy(() => import('./pages/PartyMemberProfileUpdate'));
const PartyMemberSelfReview02A = React.lazy(() => import('./pages/PartyMemberSelfReview02A'));
const PartyMemberSelfReview02B = React.lazy(() => import('./pages/PartyMemberSelfReview02B'));
const PartyMemberCommitment = React.lazy(() => import('./pages/PartyMemberCommitment'));
const PartyDocumentEditor = React.lazy(() => import('./pages/PartyDocumentEditor'));
const PartyWorkHub = React.lazy(() => import('./pages/PartyWorkHub'));
const PartyScoreEvaluator = React.lazy(() => import('./pages/PartyScoreEvaluator'));
const PartyCollectiveReview01 = React.lazy(() => import('./pages/PartyCollectiveReview01'));
const PartyStudentReview02C = React.lazy(() => import('./pages/PartyStudentReview02C'));
const NotFound = React.lazy(() => import('./pages/NotFound'));

const FallbackLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <div className="text-secondary" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
      <p style={{ fontWeight: 500 }}>Đang tải công cụ...</p>
    </div>
  </div>
);

function App() {
  return (
    <GoogleAuthProviderWrapper>
      <NotificationProvider>
        <AuthProvider>
          <BrowserRouter>
          <SeoHeadManager />
          <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="pdf-editor" element={
              <Suspense fallback={<FallbackLoader />}><PdfEditor /></Suspense>
            } />
            <Route path="pdf-merge-split" element={
              <Suspense fallback={<FallbackLoader />}><PdfMergeSplit /></Suspense>
            } />
            <Route path="xoa-trang-pdf" element={
              <Suspense fallback={<FallbackLoader />}><DeletePdfPages /></Suspense>
            } />
            <Route path="pdf-to-image" element={
              <Suspense fallback={<FallbackLoader />}><PdfToImage /></Suspense>
            } />
            <Route path="pdf-compare" element={
              <Suspense fallback={<FallbackLoader />}><PdfCompare /></Suspense>
            } />
            <Route path="pdf-compressor" element={
              <Suspense fallback={<FallbackLoader />}><PdfCompressor /></Suspense>
            } />
            <Route path="image-compressor" element={
              <Suspense fallback={<FallbackLoader />}><ImageCompressor /></Suspense>
            } />
            <Route path="image-converter" element={
              <Suspense fallback={<FallbackLoader />}><ImageConverter /></Suspense>
            } />
            <Route path="crop-anh" element={
              <Suspense fallback={<FallbackLoader />}><ImageCrop /></Suspense>
            } />
            <Route path="resize-anh" element={
              <Suspense fallback={<FallbackLoader />}><ImageResize /></Suspense>
            } />
            <Route path="tang-do-net-anh" element={
              <Suspense fallback={<FallbackLoader />}><ImageEnhance /></Suspense>
            } />
            <Route path="qr-link" element={
              <Suspense fallback={<FallbackLoader />}><QrLink /></Suspense>
            } />
            <Route path="bao-mat-pdf" element={
              <Suspense fallback={<FallbackLoader />}><PdfSecurity /></Suspense>
            } />
            <Route path="watermark-studio" element={
              <Suspense fallback={<FallbackLoader />}><WatermarkStudio /></Suspense>
            } />
            <Route path="dong-dau-pdf" element={
              <Suspense fallback={<FallbackLoader />}><PdfWatermark /></Suspense>
            } />
            <Route path="ky-ten-pdf" element={
              <Suspense fallback={<FallbackLoader />}><PdfSign /></Suspense>
            } />
            <Route path="sign-pdf" element={
              <Suspense fallback={<FallbackLoader />}><PdfSign /></Suspense>
            } />

            <Route path="jpg-sang-pdf" element={
              <Suspense fallback={<FallbackLoader />}><JpgToPdf /></Suspense>
            } />
            <Route path="xoa-nen-mau" element={
              <Suspense fallback={<FallbackLoader />}><ChromaKeyEraser /></Suspense>
            } />
            <Route path="ghep-anh-nghe-thuat" element={
              <Suspense fallback={<FallbackLoader />}><PhotoCollage /></Suspense>
            } />
            <Route path="photo-collage" element={
              <Suspense fallback={<FallbackLoader />}><PhotoCollage /></Suspense>
            } />
            <Route path="bo-loc-anh" element={
              <Suspense fallback={<FallbackLoader />}><PhotoFilterStudio /></Suspense>
            } />
            <Route path="photo-filter" element={
              <Suspense fallback={<FallbackLoader />}><PhotoFilterStudio /></Suspense>
            } />
            <Route path="tai-video-am-thanh" element={
              <Suspense fallback={<FallbackLoader />}><MediaDownloader /></Suspense>
            } />
            <Route path="media-downloader" element={
              <Suspense fallback={<FallbackLoader />}><MediaDownloader /></Suspense>
            } />
            <Route path="tai-video" element={
              <Suspense fallback={<FallbackLoader />}><MediaDownloader /></Suspense>
            } />
            <Route path="quay-man-hinh" element={
              <Suspense fallback={<FallbackLoader />}><ScreenRecorder /></Suspense>
            } />
            <Route path="quay-man" element={
              <Suspense fallback={<FallbackLoader />}><ScreenRecorder /></Suspense>
            } />
            <Route path="quay-man-hinh-online" element={
              <Suspense fallback={<FallbackLoader />}><ScreenRecorder /></Suspense>
            } />
            <Route path="screen-recorder" element={
              <Suspense fallback={<FallbackLoader />}><ScreenRecorder /></Suspense>
            } />
            <Route path="tao-ma-qr-nang-cao" element={
              <Suspense fallback={<FallbackLoader />}><CustomQrGenerator /></Suspense>
            } />
            <Route path="custom-qr" element={
              <Suspense fallback={<FallbackLoader />}><CustomQrGenerator /></Suspense>
            } />
            <Route path="cat-video" element={
              <Suspense fallback={<FallbackLoader />}><VideoCutter /></Suspense>
            } />
            <Route path="video-cutter" element={
              <Suspense fallback={<FallbackLoader />}><VideoCutter /></Suspense>
            } />
            <Route path="login" element={
              <Suspense fallback={<FallbackLoader />}><Login /></Suspense>
            } />
            <Route path="register" element={
              <Suspense fallback={<FallbackLoader />}><Register /></Suspense>
            } />
            <Route path="forgot-password" element={
              <Suspense fallback={<FallbackLoader />}><ForgotPassword /></Suspense>
            } />
            <Route path="xoa-dau-tieng-viet" element={
              <Suspense fallback={<FallbackLoader />}><RemoveAccents /></Suspense>
            } />
            <Route path="dashboard" element={
              <Suspense fallback={<FallbackLoader />}><Dashboard /></Suspense>
            } />
            <Route path="thong-tin-ca-nhan" element={
              <Suspense fallback={<FallbackLoader />}><Profile /></Suspense>
            } />
            <Route path="profile" element={
              <Suspense fallback={<FallbackLoader />}><Profile /></Suspense>
            } />
            <Route path="admin" element={
              <Suspense fallback={<FallbackLoader />}><Admin /></Suspense>
            } />
            <Route path="tao-khung" element={
              <Suspense fallback={<FallbackLoader />}><FrameCreator /></Suspense>
            } />
            <Route path="f/:slug" element={
              <Suspense fallback={<FallbackLoader />}><FrameViewer /></Suspense>
            } />
            <Route path="sao-chep-drive" element={
              <Suspense fallback={<FallbackLoader />}><DriveCopy /></Suspense>
            } />
            <Route path="cat-ghep-am-thanh" element={
              <Suspense fallback={<FallbackLoader />}><AudioEditor /></Suspense>
            } />
            <Route path="doc-van-ban" element={
              <Suspense fallback={<FallbackLoader />}><TextToSpeech /></Suspense>
            } />
            <Route path="tao-anh-ai" element={
              <Suspense fallback={<FallbackLoader />}><AiImageGenerator /></Suspense>
            } />
            <Route path="xuat-ma-nhung" element={
              <Suspense fallback={<FallbackLoader />}><InteractiveEmbed /></Suspense>
            } />
            <Route path="the-ghi-nho-flashcard" element={
              <Suspense fallback={<FallbackLoader />}><FlashcardDeck /></Suspense>
            } />
            <Route path="anh-tuong-tac-hotspot" element={
              <Suspense fallback={<FallbackLoader />}><HotspotStudio /></Suspense>
            } />
            <Route path="vong-quay-lop-hoc" element={
              <Suspense fallback={<FallbackLoader />}><ClassroomWheel /></Suspense>
            } />
            <Route path="phieu-bai-tap-tuong-tac" element={
              <Suspense fallback={<FallbackLoader />}><InteractiveWorksheet /></Suspense>
            } />
            <Route path="tinh-huong-phan-nhanh" element={
              <Suspense fallback={<FallbackLoader />}><BranchingScenario /></Suspense>
            } />
            <Route path="doi-chieu-truoc-sau" element={
              <Suspense fallback={<FallbackLoader />}><BeforeAfterCompare /></Suspense>
            } />
            <Route path="quy-trinh-sop" element={
              <Suspense fallback={<FallbackLoader />}><ProcessOrdering /></Suspense>
            } />
            <Route path="phan-loai-ghep-noi" element={
              <Suspense fallback={<FallbackLoader />}><SortingGame /></Suspense>
            } />
            <Route path="bang-tinh-chuyen-nganh" element={
              <Suspense fallback={<FallbackLoader />}><FormulaCalculator /></Suspense>
            } />
            <Route path="dong-ho-hoat-dong" element={
              <Suspense fallback={<FallbackLoader />}><ClassroomActivityTimer /></Suspense>
            } />
            <Route path="buc-tuong-cau-hoi" element={
              <Suspense fallback={<FallbackLoader />}><AnonymousQaWall /></Suspense>
            } />
            <Route path="quan-ly-thi-trac-nghiem" element={
              <Suspense fallback={<FallbackLoader />}><QuizManager /></Suspense>
            } />
            <Route path="soan-de-thi-ai" element={
              <Suspense fallback={<FallbackLoader />}><SyllabusExamGenerator /></Suspense>
            } />
            <Route path="soan-bai-giang-ai" element={
              <Suspense fallback={<FallbackLoader />}><AiLessonSlideStudio /></Suspense>
            } />
            <Route path="tao-slide-ai" element={
              <Suspense fallback={<FallbackLoader />}><AiLessonSlideStudio /></Suspense>
            } />
            <Route path="phong-thi/:quizId" element={
              <Suspense fallback={<FallbackLoader />}><QuizExam /></Suspense>
            } />
            <Route path="phong-thi" element={
              <Suspense fallback={<FallbackLoader />}><QuizExam /></Suspense>
            } />
            <Route path="tao-anh-the" element={
              <Suspense fallback={<FallbackLoader />}><IdPhotoStudio /></Suspense>
            } />
            <Route path="anh-the-ai" element={
              <Suspense fallback={<FallbackLoader />}><IdPhotoStudio /></Suspense>
            } />
            <Route path="diem-danh" element={
              <Suspense fallback={<FallbackLoader />}><AttendanceCheckIn /></Suspense>
            } />
            <Route path="diem-danh/:code" element={
              <Suspense fallback={<FallbackLoader />}><AttendanceCheckIn /></Suspense>
            } />
            <Route path="quan-ly-diem-danh" element={
              <Suspense fallback={<FallbackLoader />}><AttendanceManager /></Suspense>
            } />
            <Route path="nop-bai-thuc-hanh" element={
              <AuthGate featureTitle="Quản Lý Nộp Bài Thực Hành" returnUrl="/nop-bai-thuc-hanh">
                <Suspense fallback={<FallbackLoader />}><PracticeSubmissionManager /></Suspense>
              </AuthGate>
            } />
            <Route path="nop-bai" element={
              <Suspense fallback={<FallbackLoader />}><PracticeSubmit /></Suspense>
            } />
            <Route path="nop-bai/:code" element={
              <Suspense fallback={<FallbackLoader />}><PracticeSubmit /></Suspense>
            } />
            <Route path="bang-vinh-danh" element={
              <Suspense fallback={<FallbackLoader />}><LeaderboardManager /></Suspense>
            } />
            <Route path="dau-truong-live" element={
              <Suspense fallback={<FallbackLoader />}><LiveBattleHost /></Suspense>
            } />
            <Route path="dau-truong-live/:roomId" element={
              <Suspense fallback={<FallbackLoader />}><LiveBattleHost /></Suspense>
            } />
            <Route path="dau-truong" element={
              <Suspense fallback={<FallbackLoader />}><LiveBattlePlayer /></Suspense>
            } />
            <Route path="kich-ban-video-ai" element={
              <Suspense fallback={<FallbackLoader />}><AiVideoScriptStudio /></Suspense>
            } />
            <Route path="ai-video-script" element={
              <Suspense fallback={<FallbackLoader />}><AiVideoScriptStudio /></Suspense>
            } />
            <Route path="dau-truong/:pinCode" element={
              <Suspense fallback={<FallbackLoader />}><LiveBattlePlayer /></Suspense>
            } />
            <Route path="hoi-dap-pdf-ai" element={
              <Suspense fallback={<FallbackLoader />}><ChatWithPdf /></Suspense>
            } />
            <Route path="ai-podcast-studio" element={
              <Suspense fallback={<FallbackLoader />}><AiPodcastStudio /></Suspense>
            } />
            <Route path="podcast-ai" element={
              <Suspense fallback={<FallbackLoader />}><AiPodcastStudio /></Suspense>
            } />
            <Route path="tro-choi-giang-day" element={
              <Suspense fallback={<FallbackLoader />}><TeachingGamesStudio /></Suspense>
            } />
            <Route path="classroom-games" element={
              <Suspense fallback={<FallbackLoader />}><TeachingGamesStudio /></Suspense>
            } />
            <Route path="danh-so-trang-pdf" element={
              <Suspense fallback={<FallbackLoader />}><PdfPageNumber /></Suspense>
            } />
            <Route path="pdf-page-number" element={
              <Suspense fallback={<FallbackLoader />}><PdfPageNumber /></Suspense>
            } />
            <Route path="photo-enhancer" element={
              <Suspense fallback={<FallbackLoader />}><PhotoEnhanceStudio /></Suspense>
            } />
            <Route path="nang-cap-anh" element={
              <Suspense fallback={<FallbackLoader />}><PhotoEnhanceStudio /></Suspense>
            } />
            <Route path="tim-file-trung" element={
              <Suspense fallback={<FallbackLoader />}><DuplicateFileFinder /></Suspense>
            } />
            <Route path="duplicate-finder" element={
              <Suspense fallback={<FallbackLoader />}><DuplicateFileFinder /></Suspense>
            } />
            <Route path="toi-uu-may-tinh" element={
              <Suspense fallback={<FallbackLoader />}><SystemOptimizer /></Suspense>
            } />
            <Route path="system-cleaner" element={
              <Suspense fallback={<FallbackLoader />}><SystemOptimizer /></Suspense>
            } />
            <Route path="kiem-tra-ban-quyen-video" element={
              <Suspense fallback={<FallbackLoader />}><VideoComplianceChecker /></Suspense>
            } />
            <Route path="video-compliance" element={
              <Suspense fallback={<FallbackLoader />}><VideoComplianceChecker /></Suspense>
            } />
            <Route path="kiem-tra-dao-van-chinh-ta" element={
              <Suspense fallback={<FallbackLoader />}><DocComplianceChecker /></Suspense>
            } />
            <Route path="kiem-tra-chinh-ta" element={
              <Suspense fallback={<FallbackLoader />}><DocComplianceChecker /></Suspense>
            } />
            <Route path="doc-compliance" element={
              <Suspense fallback={<FallbackLoader />}><DocComplianceChecker /></Suspense>
            } />
            <Route path="noi-video" element={
              <Suspense fallback={<FallbackLoader />}><VideoMerger /></Suspense>
            } />
            <Route path="video-merger" element={
              <Suspense fallback={<FallbackLoader />}><VideoMerger /></Suspense>
            } />
            <Route path="tao-phu-de-video" element={
              <Suspense fallback={<FallbackLoader />}><AutoSubtitleStudio /></Suspense>
            } />
            <Route path="auto-subtitle" element={
              <Suspense fallback={<FallbackLoader />}><AutoSubtitleStudio /></Suspense>
            } />
            <Route path="tach-am-thanh-video" element={
              <Suspense fallback={<FallbackLoader />}><VideoToAudioExtractor /></Suspense>
            } />
            <Route path="video-to-audio" element={
              <Suspense fallback={<FallbackLoader />}><VideoToAudioExtractor /></Suspense>
            } />
            {/* Nhóm chức năng Công tác Đảng */}
            <Route path="cong-tac-dang" element={
              <Suspense fallback={<FallbackLoader />}><PartyWorkHub /></Suspense>
            } />
            <Route path="bo-sung-ho-so-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberProfileUpdate /></Suspense>
            } />
            <Route path="party-member-profile" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberProfileUpdate /></Suspense>
            } />
            <Route path="ban-kiem-diem-dang-vien-mau-02a" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberSelfReview02A /></Suspense>
            } />
            <Route path="kiem-diem-dang-vien-02a" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberSelfReview02A /></Suspense>
            } />
            <Route path="ban-kiem-diem-dang-vien-mau-02b" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberSelfReview02B /></Suspense>
            } />
            <Route path="kiem-diem-dang-vien-02b" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberSelfReview02B /></Suspense>
            } />
            <Route path="ban-cam-ket-tu-duong-ren-luyen-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberCommitment /></Suspense>
            } />
            <Route path="cam-ket-tu-duong-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberCommitment /></Suspense>
            } />
            <Route path="ban-cam-ket-tu-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberCommitment /></Suspense>
            } />
            <Route path="cam-ket-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberCommitment /></Suspense>
            } />
            <Route path="ban-cam-ket-tu-duong" element={
              <Suspense fallback={<FallbackLoader />}><PartyMemberCommitment /></Suspense>
            } />
            <Route path="soan-thao-bieu-mau-dang/:templateId" element={
              <Suspense fallback={<FallbackLoader />}><PartyDocumentEditor /></Suspense>
            } />
            <Route path="soan-thao-bieu-mau-dang" element={
              <Suspense fallback={<FallbackLoader />}><PartyDocumentEditor /></Suspense>
            } />
            {/* Bộ công cụ mới theo Hướng dẫn số 397-HD/ĐU ngày 20/11/2026 */}
            <Route path="cham-diem-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyScoreEvaluator /></Suspense>
            } />
            <Route path="bieu-diem-danh-gia-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyScoreEvaluator /></Suspense>
            } />
            <Route path="phu-luc-danh-gia-dang-vien" element={
              <Suspense fallback={<FallbackLoader />}><PartyScoreEvaluator /></Suspense>
            } />
            <Route path="kiem-diem-tap-the-mau-01" element={
              <Suspense fallback={<FallbackLoader />}><PartyCollectiveReview01 /></Suspense>
            } />
            <Route path="ban-kiem-diem-tap-the-mau-01" element={
              <Suspense fallback={<FallbackLoader />}><PartyCollectiveReview01 /></Suspense>
            } />
            <Route path="ban-kiem-diem-dang-vien-mau-02c" element={
              <Suspense fallback={<FallbackLoader />}><PartyStudentReview02C /></Suspense>
            } />
            <Route path="kiem-diem-dang-vien-hssv-mau-02c" element={
              <Suspense fallback={<FallbackLoader />}><PartyStudentReview02C /></Suspense>
            } />
            {/* 404 Catch-All Route: Bắt mọi route không tồn tại thay vì để màn hình trắng */}
            <Route path="*" element={
              <Suspense fallback={<FallbackLoader />}><NotFound /></Suspense>
            } />
          </Route>
          {/* Dedicated Embed Player (No Navbar, No Footer for LMS/Iframe) */}
          <Route path="embed-player" element={
            <Suspense fallback={<FallbackLoader />}><EmbedPlayer /></Suspense>
          } />
          </Routes>
          </BrowserRouter>
        </AuthProvider>
      </NotificationProvider>
    </GoogleAuthProviderWrapper>
  );
}

export default App;

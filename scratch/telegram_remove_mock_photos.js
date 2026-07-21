const fs = require('fs');

const path = 'c:/Users/Administrator/Desktop/HprimeProject/square-ui-chat/components/chat/attachment-drawer.tsx';
let content = fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

// 1. Remove mockRecentPhotos declaration
const targetMockList = `  // Mock list of simulated recent photos
  const mockRecentPhotos = [
    { id: 1, grad: "from-pink-500 to-rose-500" },
    { id: 2, grad: "from-indigo-500 to-purple-500" },
    { id: 3, grad: "from-amber-400 to-orange-500" },
    { id: 4, grad: "from-teal-400 to-emerald-500" },
    { id: 5, grad: "from-blue-500 to-cyan-500" },
  ];`;

if (content.includes(targetMockList)) {
  content = content.replace(targetMockList, '');
  console.log("Mock list declaration removed!");
} else {
  console.error("Target mock list not found!");
}

// 2. Remove Horizontal Carousel JSX
const targetCarousel = `      {/* Horizontal Carousel of Recent Photos */}
      <div className="flex gap-2.5 overflow-x-auto pb-3.5 no-scrollbar scroll-smooth">
        {mockRecentPhotos.map((photo) => (
          <div
            key={photo.id}
            onClick={onSelectGallery}
            className={\`w-[72px] h-[72px] rounded-xl bg-gradient-to-br \${photo.grad} cursor-pointer relative group shrink-0 shadow-sm border border-black/[0.03] transition-transform duration-150 active:scale-95\`}
          >
            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 rounded-xl transition-colors" />
            <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full border border-white/80 bg-white/20 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        ))}
      </div>`;

if (content.includes(targetCarousel)) {
  content = content.replace(targetCarousel, '');
  console.log("Horizontal Carousel JSX removed!");
} else {
  console.error("Target Carousel JSX not found!");
}

fs.writeFileSync(path, content.replace(/\n/g, '\r\n'), 'utf8');
console.log("Attachment drawer mock photos removed completely!");

import { Button } from "@/components/ui/button"
import { LogOut, Activity, Users, Sun, Moon } from "lucide-react"
import { useTheme } from "@/context/ThemeContext"

const Navbar = ({ user, logout, onlineCount, onToggleActivity }) => {
    const { theme, toggleTheme } = useTheme();

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-colors duration-300">
            <div className="container flex h-16 items-center justify-between px-4 sm:px-8">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                        T
                    </div>
                    <span className="hidden font-bold sm:inline-block text-xl tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                        TeamBoard
                    </span>
                </div>

                <div className="flex items-center gap-2 sm:gap-4">
                    <div className="hidden items-center gap-2 px-3 py-1 rounded-full bg-secondary border border-border sm:flex transition-colors">
                        <Users className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{onlineCount} Online</span>
                    </div>

                    <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={toggleTheme} className="rounded-full w-9 h-9" title="Toggle Theme">
                            {theme === 'dark' ? <Sun className="h-[1.2rem] w-[1.2rem] text-yellow-500" /> : <Moon className="h-[1.2rem] w-[1.2rem] text-blue-600" />}
                        </Button>

                        <Button variant="ghost" size="sm" onClick={onToggleActivity} className="gap-2 text-muted-foreground hover:text-foreground hidden sm:flex">
                            <Activity className="h-4 w-4" />
                            <span>Activity</span>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={onToggleActivity} className="sm:hidden text-muted-foreground hover:text-foreground">
                            <Activity className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="h-6 w-px bg-border mx-1" />

                    <div className="flex items-center gap-3">
                        <div className="hidden text-right lg:block">
                            <p className="text-sm font-medium leading-none">{user?.name}</p>
                            <p className="text-[10px] text-muted-foreground truncate max-w-[120px]">{user?.email}</p>
                        </div>
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 font-bold text-xs text-primary shadow-inner">
                            {getInitials(user?.name)}
                        </div>
                        <Button variant="outline" size="icon" onClick={logout} className="h-9 w-9 rounded-full border-border hover:bg-destructive hover:text-white transition-all duration-300">
                            <LogOut className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;

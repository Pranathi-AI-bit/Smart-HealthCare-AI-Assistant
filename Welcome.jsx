import { useNavigate } from "react-router-dom";
import logo from"../assets/images/logo.png";
import "../styles/Welcome.css";

function Welcome(){
    const navigate =useNavigate();
    const hour= new Date().getHours();

    let greeting="";
    let quote="";

    if(hour>=5 && hour<12){
        greeting=" ⛅ Good Morning ❤️";
        quote="Every HeartBeat Tells Your Story ❤️🎀. Let's Protect It Together 😍 ! "
    }else if(hour>=12 && hour<17){
        greeting=" 🌞Good Afternoon ❤️";
        quote="Ready To Make Healthy Choices Today?😍 Your Health Journey Starts Here ❤️🎀 !"
    }else if (hour>=17 && hour<21){
        greeting=" 🌥️ Good Evening ❤️ ";
        quote="Take A Moment To Care For YourSelf ❤️🎀. Small Healthy Steps Create A Brighter Tomorrow 😍!"
    }else{
        greeting=" 🌛Good Night ❤️ ";
        quote="Rest Well 😍, Recharge Your Body And Wake up Stronger Tomorrow! ❤️🎀"
    }

    return(
        <div className="welcome-container">
            <img src={logo} alt="Smart-Care Logo" className="welcome-logo" />
            <h1 className="title">Welcome to Smart-Care</h1>
             <p className="subtitle">Your AI HealthCare Assistant 👩‍🚀</p>
            <h2>{greeting}</h2>
            <p className="quote">{quote}</p>
            <button className="start-btn" onClick={() =>navigate("/login")}>Get Start</button>
        </div>
    );
}
export default Welcome;